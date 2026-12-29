import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { createApp } from "./app.js";
import { MemoryStore } from "./store.js";

// Pruebas de la API con el Store en memoria: no necesitan base de datos.
let base = "";
let server: ReturnType<ReturnType<typeof createApp>["listen"]>;

before(async () => {
  server = createApp(new MemoryStore(false)).listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => server.close());

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
  });
  const body = res.status === 204 ? null : await res.json();
  return { status: res.status, body };
}

test("CRUD de productos y venta que descuenta stock", async () => {
  const created = await request("/api/products", {
    method: "POST",
    body: JSON.stringify({ name: "Té verde 100 g", sku: "TE-100", price: 85, stock: 10 }),
  });
  assert.equal(created.status, 201);
  const id = created.body.id;

  const duplicate = await request("/api/products", {
    method: "POST",
    body: JSON.stringify({ name: "Otro té", sku: "TE-100", price: 90, stock: 5 }),
  });
  assert.equal(duplicate.status, 409);

  const sale = await request("/api/sales", {
    method: "POST",
    body: JSON.stringify({ productId: id, quantity: 3 }),
  });
  assert.equal(sale.status, 201);
  assert.equal(sale.body.total, 255);

  const products = await request("/api/products");
  assert.equal(products.body[0].stock, 7);

  const tooMuch = await request("/api/sales", {
    method: "POST",
    body: JSON.stringify({ productId: id, quantity: 99 }),
  });
  assert.equal(tooMuch.status, 409);

  const summary = await request("/api/summary");
  assert.equal(summary.body.totalProducts, 1);
  assert.equal(summary.body.totalRevenue, 255);

  const updated = await request(`/api/products/${id}`, {
    method: "PUT",
    body: JSON.stringify({ name: "Té verde 100 g", sku: "TE-100", price: 95, stock: 20 }),
  });
  assert.equal(updated.body.price, 95);

  const deleted = await request(`/api/products/${id}`, { method: "DELETE" });
  assert.equal(deleted.status, 204);
});

test("validación de entrada", async () => {
  const bad = await request("/api/products", {
    method: "POST",
    body: JSON.stringify({ name: "", sku: "", price: -1, stock: 1.5 }),
  });
  assert.equal(bad.status, 400);
});
