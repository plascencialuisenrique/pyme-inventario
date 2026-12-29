# Inventario PyME

Sistema simple de inventario y ventas para una PyME: alta/edición/baja de productos,
registro de ventas que descuenta stock automáticamente y una vista de resumen
(productos, stock total, stock bajo, ventas e ingresos).

Proyecto de portafolio full stack de Luis Enrique Plascencia Jiménez.

## Stack

- **Frontend:** React + TypeScript + Vite
- **Backend:** Node.js + TypeScript + Express (API REST)
- **Base de datos:** PostgreSQL (con Docker Compose para desarrollo local)
- **Pruebas:** `node:test` sobre la API

## Cómo correrlo

Requisitos: Node.js 20+ y Docker (solo para PostgreSQL).

### 1. Base de datos

```bash
docker compose up -d
```

Levanta PostgreSQL en `localhost:5432` (usuario/clave/base: `pyme` / `pyme` / `pyme_inventario`).
Las tablas se crean solas al arrancar el backend y se siembran 4 productos de ejemplo
si la tabla está vacía.

### 2. Backend (puerto 4000)

```bash
cd backend
npm install
DATABASE_URL=postgres://pyme:pyme@localhost:5432/pyme_inventario npm run dev
```

> Sin `DATABASE_URL` el backend arranca con datos en memoria (útil para demo y pruebas);
> los datos se pierden al reiniciar.

### 3. Frontend (puerto 5173)

```bash
cd frontend
npm install
npm run dev
```

Abre http://localhost:5173. Si la API corre en otra URL, define `VITE_API_URL` en `frontend/.env`.

### Pruebas y build

```bash
cd backend && npm test     # compila y corre las pruebas de la API
cd frontend && npm run build
```

## Endpoints

| Método | Ruta               | Descripción                                  |
|--------|--------------------|----------------------------------------------|
| GET    | `/api/health`      | Estado de la API                             |
| GET    | `/api/products`    | Lista de productos                           |
| POST   | `/api/products`    | Crear producto `{name, sku, price, stock}`   |
| PUT    | `/api/products/:id`| Editar producto                              |
| DELETE | `/api/products/:id`| Eliminar producto                            |
| GET    | `/api/sales`       | Ventas (más recientes primero)               |
| POST   | `/api/sales`       | Registrar venta `{productId, quantity}`; descuenta stock |
| GET    | `/api/summary`     | Resumen: productos, stock, stock bajo, ventas, ingresos |

Errores en formato `{ "error": "mensaje" }` con código 400 (datos inválidos),
404 (no encontrado) o 409 (SKU duplicado o stock insuficiente).

## Estructura

```
.
├── docker-compose.yml      # PostgreSQL local
├── backend/
│   └── src/
│       ├── index.ts        # arranque: elige PostgreSQL o memoria
│       ├── app.ts          # rutas REST + validación de entrada
│       ├── store.ts        # contrato de datos + implementación en memoria
│       ├── pgStore.ts      # implementación PostgreSQL (venta en transacción)
│       ├── types.ts        # Product, Sale, Summary
│       └── app.test.ts     # pruebas de la API
└── frontend/
    └── src/
        ├── App.tsx         # resumen, formularios, tablas
        ├── api.ts          # cliente HTTP de la API
        ├── types.ts
        └── styles.css
```

## Decisiones de diseño

- **Contrato `Store`:** las rutas no saben si detrás hay PostgreSQL o memoria.
  Eso permite probar la API sin base de datos y cambiar el almacenamiento sin tocar rutas.
- **Venta en transacción:** al vender, PostgreSQL bloquea la fila del producto
  (`SELECT ... FOR UPDATE`), valida stock, descuenta e inserta la venta en una
  transacción; si algo falla, todo se revierte. Nunca se vende más de lo que hay.
- **Validación en el servidor:** nombre/SKU obligatorios, precio ≥ 0, stock entero ≥ 0,
  SKU único. El frontend muestra el mensaje de error que devuelve la API.
- **Precio guardado en la venta:** cada venta guarda su `unit_price`, así un cambio
  de precio posterior no altera el historial de ingresos.
