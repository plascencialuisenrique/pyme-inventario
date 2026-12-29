import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { HttpError, type Store } from "./store.js";
import type { ProductInput } from "./types.js";

// Validación de entrada: la API nunca confía en lo que manda el cliente.
function parseProductInput(body: unknown): ProductInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const sku = typeof b.sku === "string" ? b.sku.trim().toUpperCase() : "";
  const price = Number(b.price);
  const stock = Number(b.stock);
  if (!name) throw new HttpError(400, "El nombre es obligatorio");
  if (!sku) throw new HttpError(400, "El SKU es obligatorio");
  if (!Number.isFinite(price) || price < 0) throw new HttpError(400, "El precio debe ser un número mayor o igual a 0");
  if (!Number.isInteger(stock) || stock < 0) throw new HttpError(400, "El stock debe ser un entero mayor o igual a 0");
  return { name, sku, price, stock };
}

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "Id inválido");
  return id;
}

// La app se crea con un Store inyectado: en producción PgStore, en pruebas MemoryStore.
export function createApp(store: Store) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  app.get("/api/products", async (_req, res, next) => {
    try { res.json(await store.listProducts()); } catch (err) { next(err); }
  });

  app.post("/api/products", async (req, res, next) => {
    try { res.status(201).json(await store.createProduct(parseProductInput(req.body))); }
    catch (err) { next(err); }
  });

  app.put("/api/products/:id", async (req, res, next) => {
    try { res.json(await store.updateProduct(parseId(req.params.id), parseProductInput(req.body))); }
    catch (err) { next(err); }
  });

  app.delete("/api/products/:id", async (req, res, next) => {
    try { await store.deleteProduct(parseId(req.params.id)); res.status(204).send(); }
    catch (err) { next(err); }
  });

  app.get("/api/sales", async (_req, res, next) => {
    try { res.json(await store.listSales()); } catch (err) { next(err); }
  });

  app.post("/api/sales", async (req, res, next) => {
    try {
      const productId = Number((req.body as Record<string, unknown>)?.productId);
      const quantity = Number((req.body as Record<string, unknown>)?.quantity);
      if (!Number.isInteger(productId) || productId <= 0) throw new HttpError(400, "productId inválido");
      if (!Number.isInteger(quantity) || quantity <= 0) throw new HttpError(400, "La cantidad debe ser un entero mayor a 0");
      res.status(201).json(await store.createSale(productId, quantity));
    } catch (err) { next(err); }
  });

  app.get("/api/summary", async (_req, res, next) => {
    try { res.json(await store.summary()); } catch (err) { next(err); }
  });

  // Manejador de errores central: HttpError trae su código; lo demás es 500.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
    } else {
      console.error(err);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  });

  return app;
}
