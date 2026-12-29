import { createApp } from "./app.js";
import { PgStore } from "./pgStore.js";
import { MemoryStore, type Store } from "./store.js";

// Si hay DATABASE_URL se usa PostgreSQL; si no, memoria (solo para demo/pruebas).
async function main(): Promise<void> {
  const port = Number(process.env.PORT ?? 4000);
  let store: Store;

  if (process.env.DATABASE_URL) {
    const pgStore = new PgStore(process.env.DATABASE_URL);
    await pgStore.init();
    store = pgStore;
    console.log("Base de datos: PostgreSQL");
  } else {
    store = new MemoryStore();
    console.log("Sin DATABASE_URL: usando datos en memoria (se pierden al reiniciar)");
  }

  createApp(store).listen(port, () => {
    console.log(`API lista en http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error("No se pudo arrancar el servidor:", err);
  process.exit(1);
});
