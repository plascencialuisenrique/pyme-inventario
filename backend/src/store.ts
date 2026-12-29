import type { Product, ProductInput, Sale, Summary } from "./types.js";

// Error de negocio con código HTTP, para responder 400/404/409 sin ensuciar las rutas.
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Contrato de datos: la API no sabe si detrás hay PostgreSQL o memoria.
// Esto permite probar la API sin base de datos y cambiar el almacenamiento sin tocar rutas.
export interface Store {
  listProducts(): Promise<Product[]>;
  createProduct(input: ProductInput): Promise<Product>;
  updateProduct(id: number, input: ProductInput): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  listSales(): Promise<Sale[]>;
  createSale(productId: number, quantity: number): Promise<Sale>;
  summary(): Promise<Summary>;
}

// Datos de ejemplo para que el proyecto se vea vivo desde el primer arranque.
export const SEED_PRODUCTS: ProductInput[] = [
  { name: "Café molido 500 g", sku: "CAF-500", price: 145, stock: 24 },
  { name: "Azúcar morena 1 kg", sku: "AZU-1000", price: 38, stock: 40 },
  { name: "Leche entera 1 L", sku: "LEC-1000", price: 29.5, stock: 4 },
  { name: "Pan dulce pieza", sku: "PAN-001", price: 18, stock: 60 },
];

function summarize(products: Product[], sales: Sale[]): Summary {
  return {
    totalProducts: products.length,
    totalStock: products.reduce((sum, p) => sum + p.stock, 0),
    lowStockProducts: products.filter((p) => p.stock <= 5).length,
    totalSales: sales.length,
    totalRevenue: round2(sales.reduce((sum, s) => sum + s.total, 0)),
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// Implementación en memoria: se usa si no hay DATABASE_URL (demo/pruebas).
// Ojo: los datos se pierden al reiniciar; para uso real está PgStore.
export class MemoryStore implements Store {
  private products: Product[] = [];
  private sales: Sale[] = [];
  private nextProductId = 1;
  private nextSaleId = 1;

  constructor(seed = true) {
    if (seed) {
      for (const input of SEED_PRODUCTS) {
        this.products.push({ ...input, id: this.nextProductId++, createdAt: new Date().toISOString() });
      }
    }
  }

  async listProducts(): Promise<Product[]> {
    return [...this.products].sort((a, b) => a.id - b.id);
  }

  async createProduct(input: ProductInput): Promise<Product> {
    if (this.products.some((p) => p.sku === input.sku)) {
      throw new HttpError(409, `Ya existe un producto con SKU ${input.sku}`);
    }
    const product: Product = { ...input, id: this.nextProductId++, createdAt: new Date().toISOString() };
    this.products.push(product);
    return product;
  }

  async updateProduct(id: number, input: ProductInput): Promise<Product> {
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) throw new HttpError(404, "Producto no encontrado");
    if (this.products.some((p) => p.sku === input.sku && p.id !== id)) {
      throw new HttpError(409, `Ya existe un producto con SKU ${input.sku}`);
    }
    this.products[index] = { ...this.products[index], ...input };
    return this.products[index];
  }

  async deleteProduct(id: number): Promise<void> {
    const before = this.products.length;
    this.products = this.products.filter((p) => p.id !== id);
    if (this.products.length === before) throw new HttpError(404, "Producto no encontrado");
  }

  async listSales(): Promise<Sale[]> {
    return [...this.sales].sort((a, b) => b.id - a.id);
  }

  async createSale(productId: number, quantity: number): Promise<Sale> {
    const product = this.products.find((p) => p.id === productId);
    if (!product) throw new HttpError(404, "Producto no encontrado");
    if (product.stock < quantity) {
      throw new HttpError(409, `Stock insuficiente: quedan ${product.stock} unidades`);
    }
    // La venta descuenta stock en el mismo paso: nunca se vende más de lo que hay.
    product.stock -= quantity;
    const sale: Sale = {
      id: this.nextSaleId++,
      productId,
      productName: product.name,
      quantity,
      unitPrice: product.price,
      total: round2(product.price * quantity),
      createdAt: new Date().toISOString(),
    };
    this.sales.push(sale);
    return sale;
  }

  async summary(): Promise<Summary> {
    return summarize(this.products, this.sales);
  }
}
