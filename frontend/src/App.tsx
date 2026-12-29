import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, type ProductInput } from "./api";
import type { Product, Sale, Summary } from "./types";

const money = (n: number) =>
  n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });

const emptyForm: ProductInput = { name: "", sku: "", price: 0, stock: 0 };

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [form, setForm] = useState<ProductInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saleProductId, setSaleProductId] = useState<number>(0);
  const [saleQuantity, setSaleQuantity] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Carga todo junto: productos, ventas recientes y tarjetas de resumen.
  const refresh = useCallback(async () => {
    const [p, s, sum] = await Promise.all([api.listProducts(), api.listSales(), api.summary()]);
    setProducts(p);
    setSales(s);
    setSummary(sum);
    if (p.length > 0) setSaleProductId((current) => current || p[0].id);
  }, []);

  useEffect(() => {
    refresh()
      .catch(() => setError("No se pudo conectar con la API. ¿Está corriendo el backend en el puerto 4000?"))
      .finally(() => setLoading(false));
  }, [refresh]);

  // Envuelve cada acción: limpia el error, ejecuta y recarga los datos.
  async function run(action: () => Promise<void>) {
    setError("");
    try {
      await action();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo salió mal");
    }
  }

  function submitProduct(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (editingId === null) await api.createProduct(form);
      else await api.updateProduct(editingId, form);
      setForm(emptyForm);
      setEditingId(null);
    });
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({ name: product.name, sku: product.sku, price: product.price, stock: product.stock });
  }

  function submitSale(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await api.createSale(saleProductId, saleQuantity);
      setSaleQuantity(1);
    });
  }

  if (loading) return <main className="page"><p>Cargando…</p></main>;

  return (
    <main className="page">
      <header>
        <h1>Inventario PyME</h1>
        <p>Productos, ventas y stock en un solo lugar.</p>
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      {summary && (
        <section className="cards" aria-label="Resumen">
          <article><span>Productos</span><strong>{summary.totalProducts}</strong></article>
          <article><span>Unidades en stock</span><strong>{summary.totalStock}</strong></article>
          <article><span>Stock bajo (≤5)</span><strong>{summary.lowStockProducts}</strong></article>
          <article><span>Ventas</span><strong>{summary.totalSales}</strong></article>
          <article><span>Ingresos</span><strong>{money(summary.totalRevenue)}</strong></article>
        </section>
      )}

      <section className="grid">
        <form className="panel" onSubmit={submitProduct}>
          <h2>{editingId === null ? "Nuevo producto" : "Editar producto"}</h2>
          <label>Nombre
            <input required value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>SKU
            <input required value={form.sku} placeholder="CAF-500"
              onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </label>
          <label>Precio (MXN)
            <input required type="number" min="0" step="0.01" value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
          </label>
          <label>Stock
            <input required type="number" min="0" step="1" value={form.stock}
              onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
          </label>
          <div className="actions">
            <button type="submit">{editingId === null ? "Agregar" : "Guardar cambios"}</button>
            {editingId !== null && (
              <button type="button" className="secondary"
                onClick={() => { setEditingId(null); setForm(emptyForm); }}>
                Cancelar
              </button>
            )}
          </div>
        </form>

        <form className="panel" onSubmit={submitSale}>
          <h2>Registrar venta</h2>
          <label>Producto
            <select value={saleProductId} onChange={(e) => setSaleProductId(Number(e.target.value))}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {money(p.price)} (stock: {p.stock})
                </option>
              ))}
            </select>
          </label>
          <label>Cantidad
            <input required type="number" min="1" step="1" value={saleQuantity}
              onChange={(e) => setSaleQuantity(Number(e.target.value))} />
          </label>
          <button type="submit" disabled={products.length === 0}>Vender y descontar stock</button>
        </form>
      </section>

      <section className="panel">
        <h2>Productos</h2>
        {products.length === 0 ? <p>Aún no hay productos.</p> : (
          <table>
            <thead><tr><th>Nombre</th><th>SKU</th><th>Precio</th><th>Stock</th><th></th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className={p.stock <= 5 ? "low" : ""}>
                  <td>{p.name}</td><td>{p.sku}</td><td>{money(p.price)}</td><td>{p.stock}</td>
                  <td className="row-actions">
                    <button type="button" className="secondary" onClick={() => startEdit(p)}>Editar</button>
                    <button type="button" className="danger"
                      onClick={() => void run(async () => api.deleteProduct(p.id))}>
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Ventas recientes</h2>
        {sales.length === 0 ? <p>Aún no hay ventas.</p> : (
          <table>
            <thead><tr><th>Fecha</th><th>Producto</th><th>Cantidad</th><th>Total</th></tr></thead>
            <tbody>
              {sales.slice(0, 10).map((s) => (
                <tr key={s.id}>
                  <td>{new Date(s.createdAt).toLocaleString("es-MX")}</td>
                  <td>{s.productName}</td><td>{s.quantity}</td><td>{money(s.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
