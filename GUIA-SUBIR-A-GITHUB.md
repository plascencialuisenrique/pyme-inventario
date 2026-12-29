# Guía: subir el proyecto a GitHub (paso a paso)

Meta: que tu GitHub se vea como trabajo real — varios commits con mensajes claros,
no un solo commit gigante. Tu cuenta: **github.com/plascencialuisenrique**.

## 0. Antes de subir: córrelo tú una vez

No subas código que no has visto funcionar. En tu computadora:

```bash
docker compose up -d
cd backend && npm install
DATABASE_URL=postgres://pyme:pyme@localhost:5432/pyme_inventario npm run dev
# en otra terminal:
cd frontend && npm install && npm run dev
```

Abre http://localhost:5173, crea un producto y registra una venta.
Si no tienes Docker a la mano, el backend sin `DATABASE_URL` corre en memoria y también sirve para probar.

## 1. Crea el repositorio en GitHub

1. Entra a github.com con tu cuenta y pulsa **New repository** (botón verde o el `+` arriba a la derecha).
2. Nombre: `pyme-inventario` (o `inventario-pyme`).
3. Descripción: `Sistema de inventario y ventas para PyMEs — React + Node + TypeScript + PostgreSQL`.
4. Público (**Public**): si es portafolio, tiene que poder verse sin cuenta.
5. **No** marques "Add a README", ".gitignore" ni licencia: ya van en el proyecto y marcarlos crea conflictos al primer push.
6. Pulsa **Create repository** y deja la página abierta; te muestra la URL del repo.

## 2. Prepara la carpeta en tu computadora

Copia la carpeta `proyecto-portafolio-github` a donde guardas tus proyectos y renómbrala a `pyme-inventario`.
Borra `node_modules` y `dist` si vinieran (el `.gitignore` ya los excluye, pero así pesa menos).

Configura tu identidad de Git una sola vez (si no lo has hecho):

```bash
git config --global user.name "Luis Enrique Plascencia Jiménez"
git config --global user.email "TU-CORREO-DE-GITHUB"
```

## 3. Commits en partes (esto es lo que se ve profesional)

Desde la carpeta del proyecto:

```bash
git init
git branch -M main

# Commit 1: base del proyecto
git add .gitignore .env.example docker-compose.yml README.md
git commit -m "chore: estructura inicial, Docker Compose y README"

# Commit 2: backend (sin las pruebas, que van en su propio commit)
git add backend ':!backend/src/app.test.ts'
git commit -m "feat(backend): API REST de productos, ventas y resumen con PostgreSQL"

# Commit 3: pruebas del backend
git add backend/src/app.test.ts
git commit -m "test(backend): pruebas de CRUD, venta y validación"

# Commit 4: frontend
git add frontend
git commit -m "feat(frontend): panel React con resumen, productos y registro de ventas"

# Commit 5: docs de apoyo (opcional; puedes dejarlos fuera del repo)
git add GUIA-SUBIR-A-GITHUB.md GUION-ENTREVISTA.md
git commit -m "docs: guía de despliegue y notas del proyecto"
```

Revisa cómo quedó: `git log --oneline`. Debes ver 4–5 commits con mensajes que cuentan la historia.

> Consejo honesto: estos commits son de hoy. Eso está bien para un proyecto nuevo,
> pero en entrevista di la verdad: "lo construí como proyecto de portafolio".
> Lo que convence no es la fecha, es que puedas explicarlo (ver `GUION-ENTREVISTA.md`).

## 4. Sube el código

```bash
git remote add origin https://github.com/plascencialuisenrique/pyme-inventario.git
git push -u origin main
```

Si te pide iniciar sesión, GitHub ya no acepta tu contraseña en la terminal:
usa el navegador cuando lo ofrezca, o crea un token en
**Settings → Developer settings → Personal access tokens** y pégalo como contraseña.
Nunca compartas ese token con nadie (ni conmigo).

## 5. Deja el repo presentable

1. Abre el repo en GitHub y confirma que el README se ve bien y que **no** aparece `node_modules`.
2. En **About** (engrane a la derecha) agrega la descripción y temas: `react`, `typescript`, `nodejs`, `postgresql`, `express`.
3. Fija el repo en tu perfil: en tu perfil, **Customize your pins** → marca `pyme-inventario`.
4. Copia la URL del repo: esa es la que va en tu CV y en la postulación.

## 6. Siguiente paso

Cuando el repo esté arriba y puedas explicar el proyecto sin leer el guion,
retomamos la postulación a Concord AI. Antes de enviar nada hay que verificar
el canal oficial de postulación, porque el correo que circula solo aparece en
agregadores y no está confirmado en el sitio de la empresa.
