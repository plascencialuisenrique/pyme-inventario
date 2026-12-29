import type { Product, Sale, Summary } from "./types";

// URL de la API: se puede cambiar con VITE_API_URL en frontend/.env
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

// Cliente HTTP mínimo: si la API responde error, lanza el mensaje del servidor
// para mostrarlo tal cual en la interfaz.
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Error ${res.status}`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export interface ProductInput {
  name: string;
  sku: string;
  price: number;
  stock: number;
}

export const api = {
  listProducts: () => request<Product[]>("/api/products"),
  createProduct: (input: ProductInput) =>
    request<Product>("/api/products", { method: "POST", body: JSON.stringify(input) }),
  updateProduct: (id: number, input: ProductInput) =>
    request<Product>(`/api/products/${id}`, { method: "PUT", body: JSON.stringify(input) }),
  deleteProduct: (id: number) => request<void>(`/api/products/${id}`, { method: "DELETE" }),
  listSales: () => request<Sale[]>("/api/sales"),
  createSale: (productId: number, quantity: number) =>
    request<Sale>("/api/sales", { method: "POST", body: JSON.stringify({ productId, quantity }) }),
  summary: () => request<Summary>("/api/summary"),
};
