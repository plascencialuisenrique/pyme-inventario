# Guion: explicar el proyecto en entrevista

No lo memorices palabra por palabra: entiende cada bloque y dilo con tus palabras.
Si te preguntan algo que no sabes, di "eso no lo implementé; lo haría así…" — eso suma, no resta.

## Versión en español (2 minutos)

**Qué es.** "Es un sistema de inventario y ventas para una PyME. Puedes dar de alta
productos con nombre, SKU, precio y stock; registrar ventas que descuentan el stock
automáticamente; y ver un resumen con total de productos, stock bajo, ventas e ingresos.
Lo construí como proyecto de portafolio full stack, parecido al sistema de ventas e
inventario en el que colaboré en la universidad."

**Stack y por qué.** "Frontend en React con TypeScript y Vite; backend en Node con
TypeScript y Express exponiendo una API REST; PostgreSQL como base de datos, levantada
con Docker Compose para desarrollo. TypeScript en ambos lados para compartir los tipos
de Producto y Venta y detectar errores antes de correr."

**Cómo fluye una venta (de punta a punta).** "En el frontend eliges producto y cantidad
y se hace un `POST /api/sales`. El backend valida la entrada, abre una transacción en
PostgreSQL, bloquea la fila del producto con `SELECT ... FOR UPDATE`, verifica que haya
stock, descuenta, inserta la venta con el precio del momento y hace commit. Si no hay
stock, responde 409 y el frontend muestra el mensaje. Así nunca se vende más de lo que hay,
ni siquiera con dos ventas al mismo tiempo."

**Decisiones que puedo defender.**
- "Separé el acceso a datos detrás de una interfaz `Store`: hay una implementación
  PostgreSQL y otra en memoria. Las rutas no saben cuál se usa, y eso me permitió
  escribir pruebas de la API sin base de datos."
- "La validación vive en el servidor: SKU único, precio y stock no negativos.
  El cliente nunca es fuente de verdad."
- "Cada venta guarda su precio unitario, para que cambiar el precio de un producto
  no altere el historial de ingresos."
- "Los errores regresan como `{ error: mensaje }` con 400, 404 o 409 según el caso."

**Pruebas.** "Tiene pruebas con el runner nativo de Node que cubren el CRUD completo,
que la venta descuenta stock, que vender de más da 409 y la validación de entrada."

**Qué haría después (si preguntan).** "Autenticación con roles, paginación y búsqueda
de productos, historial de movimientos de inventario, y desplegarlo — backend y base
en un servicio como Railway o Render y el frontend como sitio estático. También
movería las migraciones a una herramienta formal en vez de crear tablas al arrancar."

## Preguntas probables y respuesta corta

- **¿Por qué PostgreSQL y no Mongo?** "Los datos son relacionales: una venta pertenece
  a un producto y necesito transacciones para descontar stock sin inconsistencias."
- **¿Qué pasa si dos personas venden el último producto a la vez?** "La transacción
  bloquea la fila con `FOR UPDATE`; la segunda venta espera y al leer el stock ya
  actualizado recibe 409 por stock insuficiente."
- **¿Cómo manejas errores?** "Un middleware central convierte mis errores de negocio
  en su código HTTP; cualquier otro error es 500 y se registra en consola."
- **¿Dónde están las credenciales?** "En variables de entorno (`DATABASE_URL`);
  en el repo solo va un `.env.example` sin secretos."

## Short version in English (1 minute)

"It's a small inventory and sales system for a small business. You can manage products
(name, SKU, price, stock), record sales that automatically decrease stock, and see a
summary with total products, low-stock alerts, sales and revenue.

The frontend is React with TypeScript and Vite; the backend is Node with TypeScript
and Express, exposing a REST API; data lives in PostgreSQL, run locally with Docker
Compose. When you record a sale, the backend validates the input and runs a database
transaction: it locks the product row, checks stock, decrements it and inserts the sale
with the current unit price — so you can never oversell, even with concurrent sales.

I put data access behind a `Store` interface, with a PostgreSQL implementation and an
in-memory one, which let me write API tests without a database. Next steps would be
authentication, pagination and search, and deploying it."
