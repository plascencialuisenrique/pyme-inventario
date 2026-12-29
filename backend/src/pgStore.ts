import pg from "pg";
import { HttpError, SEED_PRODUCTS, round2, type Store } from "./store.js";
import type { Product, ProductInput, Sale, Summary } from "./types.js";

// Implementación con PostgreSQL. Las tablas se crean solas al arrancar
// (CREATE TABLE IF NOT EXISTS) y se siembran datos de ejemplo si están vacías.
export class PgStore implements Store {
  private pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString });
  }

  async init(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        sku TEXT NOT NULL UNIQUE,
        price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
        stock INTEGER NOT NULL CHECK (stock >= 0),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS sales (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        unit_price NUMERIC(10,2) NOT NULL,
        total NUMERIC(10,2) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
    const { rows } = await this.pool.query("SELECT COUNT(*)::int AS count FROM products");
    if (rows[0].count === 0) {
      for (const p of SEED_PRODUCTS) await this.createProduct(p);
    }
  }

  // pg devuelve NUMERIC como string; aquí lo convertimos a number una sola vez.
  private toProduct(row: Record<string, unknown>): Product {
    return {
      id: Number(row.id),
      name: String(row.name),
      sku: String(row.sku),
      price: Number(row.price),
      stock: Number(row.stock),
      createdAt: new Date(String(row.created_at)).toISOString(),
    };
  }

  private toSale(row: Record<string, unknown>): Sale {
    return {
      id: Number(row.id),
      productId: Number(row.product_id),
      productName: String(row.product_name),
      quantity: Number(row.quantity),
      unitPrice: Number(row.unit_price),
      total: Number(row.total),
      createdAt: new Date(String(row.created_at)).toISOString(),
    };
  }

  async listProducts(): Promise<Product[]> {
    const { rows } = await this.pool.query("SELECT * FROM products ORDER BY id");
    return rows.map((r) => this.toProduct(r));
  }

  async createProduct(input: ProductInput): Promise<Product> {
    try {
      const { rows } = await this.pool.query(
        "INSERT INTO products (name, sku, price, stock) VALUES ($1,$2,$3,$4) RETURNING *",
        [input.name, input.sku, input.price, input.stock],
      );
      return this.toProduct(rows[0]);
    } catch (err) {
      if ((err as { code?: string }).code === "23505") {
        throw new HttpError(409, `Ya existe un producto con SKU ${input.sku}`);
      }
      throw err;
    }
  }

  async updateProduct(id: number, input: ProductInput): Promise<Product> {
    try {
      const { rows } = await this.pool.query(
        "UPDATE products SET name=$1, sku=$2, price=$3, stock=$4 WHERE id=$5 RETURNING *",
        [input.name, input.sku, input.price, input.stock, id],
      );
      if (rows.length === 0) throw new HttpError(404, "Producto no encontrado");
      return this.toProduct(rows[0]);
    } catch (err) {
      if ((err as { code?: string }).code === "23505") {
        throw new HttpError(409, `Ya existe un producto con SKU ${input.sku}`);
      }
      throw err;
    }
  }

  async deleteProduct(id: number): Promise<void> {
    const result = await this.pool.query("DELETE FROM products WHERE id=$1", [id]);
    if (result.rowCount === 0) throw new HttpError(404, "Producto no encontrado");
  }

  async listSales(): Promise<Sale[]> {
    const { rows } = await this.pool.query(
      `SELECT s.*, p.name AS product_name FROM sales s
       JOIN products p ON p.id = s.product_id ORDER BY s.id DESC`,
    );
    return rows.map((r) => this.toSale(r));
  }

  async createSale(productId: number, quantity: number): Promise<Sale> {
    // Transacción: bloquear la fila del producto (FOR UPDATE), validar stock,
    // descontar e insertar la venta. Si algo falla, ROLLBACK y no queda a medias.
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query("SELECT * FROM products WHERE id=$1 FOR UPDATE", [productId]);
      if (rows.length === 0) throw new HttpError(404, "Producto no encontrado");
      const product = this.toProduct(rows[0]);
      if (product.stock < quantity) {
        throw new HttpError(409, `Stock insuficiente: quedan ${product.stock} unidades`);
      }
      await client.query("UPDATE products SET stock = stock - $1 WHERE id=$2", [quantity, productId]);
      const total = round2(product.price * quantity);
      const inserted = await client.query(
        "INSERT INTO sales (product_id, quantity, unit_price, total) VALUES ($1,$2,$3,$4) RETURNING *",
        [productId, quantity, product.price, total],
      );
      await client.query("COMMIT");
      return this.toSale({ ...inserted.rows[0], product_name: product.name });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async summary(): Promise<Summary> {
    const products = await this.pool.query(
      `SELECT COUNT(*)::int AS total,
              COALESCE(SUM(stock),0)::int AS stock,
              COUNT(*) FILTER (WHERE stock <= 5)::int AS low
       FROM products`,
    );
    const sales = await this.pool.query(
      "SELECT COUNT(*)::int AS total, COALESCE(SUM(total),0) AS revenue FROM sales",
    );
    return {
      totalProducts: products.rows[0].total,
      totalStock: products.rows[0].stock,
      lowStockProducts: products.rows[0].low,
      totalSales: sales.rows[0].total,
      totalRevenue: round2(Number(sales.rows[0].revenue)),
    };
  }
}
