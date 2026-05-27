# API de Países con PostgreSQL

![Node.js](https://img.shields.io/badge/Node.js-ES%20Modules-green)
![Express](https://img.shields.io/badge/Express-5.x-lightgrey)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pg%20%7C%20pg--cursor-blue)

## Descripción

Aplicación web fullstack de nivel educativo que expone una **API REST** en Node.js para administrar información de países almacenada en **PostgreSQL**. El backend consulta y modifica datos mediante **SQL nativo** y el driver `pg`, usando **cursores** (`pg-cursor`) para lecturas paginadas y **transacciones** para operaciones de escritura consistentes en varias tablas.

La carpeta `public/` incluye una interfaz HTML con Bootstrap que consume la API para listar, crear y eliminar países.

## Objetivos de la aplicación

- Conectar una aplicación Express a una base de datos PostgreSQL mediante un **pool de conexiones**.
- Exponer endpoints REST bajo `/api/paises` para consultar, insertar y eliminar registros.
- Leer datos combinados de dos tablas relacionadas (`paises` y `paises_pib`) mediante un `JOIN`, con paginación basada en cursor.
- Garantizar integridad al crear y eliminar países usando **transacciones** que afectan a varias tablas, incluida una tabla de seguimiento web (`paises_data_web`).
- Ofrecer una interfaz de usuario sencilla para demostar el consumo de la API desde el navegador.

## Objetivos de aprendizaje

Al trabajar con este proyecto se practican conceptos del módulo **“Acceso a datos en aplicaciones Node”**:

- Configuración de variables de entorno con `dotenv`.
- Conexión a PostgreSQL con el paquete `pg` y patrón **Pool**.
- Consultas SQL parametrizadas (`$1`, `$2`, …) para evitar inyección.
- Consultas `JOIN` entre tablas relacionadas por clave (`nombre`).
- Lectura eficiente de conjuntos grandes con **cursor** (`pg-cursor`) y parámetros `limit` / `offset`.
- Operaciones **CRUD** parciales: lectura (GET), creación (POST) y eliminación (DELETE).
- **Transacciones** (`BEGIN`, `COMMIT`, `ROLLBACK`) en operaciones multi-tabla.
- Sentencias `INSERT ... ON CONFLICT ... DO UPDATE` (upsert) en PostgreSQL.
- Manejo de errores HTTP y códigos de error de PostgreSQL (por ejemplo, duplicado `23505`).
- Organización backend en capas: rutas, controladores y módulo de base de datos.
- Servir archivos estáticos y consumir la API con `fetch` desde el cliente.

> **Nota:** Este ejercicio **no utiliza ORM** (no hay Sequelize ni modelos ORM en el proyecto). El acceso a datos es **directo mediante SQL**.

## Tecnologías utilizadas

| Área | Tecnología |
|------|------------|
| Runtime | Node.js (módulos ES: `"type": "module"`) |
| Framework HTTP | Express 5 |
| Base de datos | PostgreSQL |
| Cliente SQL | `pg` (Pool de conexiones) |
| Cursores | `pg-cursor` |
| Configuración | `dotenv` |
| CORS | `cors` |
| Desarrollo | `nodemon` (devDependency) |
| Frontend | HTML, JavaScript vanilla, Bootstrap 5 (CDN) |

## Dependencias principales

Extraídas de `package.json`:

### Producción

| Paquete | Versión | Uso en el proyecto |
|---------|---------|-------------------|
| `express` | ^5.2.1 | Servidor HTTP y enrutamiento |
| `pg` | ^8.21.0 | Pool de conexiones a PostgreSQL |
| `pg-cursor` | ^2.20.0 | Lectura paginada con cursor |
| `dotenv` | ^17.4.2 | Variables de entorno |
| `cors` | ^2.8.6 | Habilitar peticiones cross-origin |

### Desarrollo

| Paquete | Versión | Uso en el proyecto |
|---------|---------|-------------------|
| `nodemon` | ^3.1.14 | Reinicio automático en desarrollo |

## Funcionalidades implementadas

### API REST (`/api/paises`)

| Método | Ruta | Controlador | Descripción |
|--------|------|-------------|-------------|
| `GET` | `/api/paises` | `getPaisesCursor` | Lista países con PIB mediante `JOIN`. Acepta query params `limit` (default `10`) y `offset` (default `0`). Usa `pg-cursor` y responde `{ ok, data, hasMore }`. |
| `POST` | `/api/paises` | `createPais` | Crea un país en transacción: inserta en `paises`, `paises_pib` y registra/actualiza `paises_data_web` con `accion = 1`. Valida campos obligatorios. Responde `201` o `409` si el país ya existe. |
| `DELETE` | `/api/paises/:nombre` | `deletePais` | Elimina un país en transacción: borra de `paises_pib` y `paises`, y actualiza `paises_data_web` con `accion = 0`. Responde `404` si no existe. |

### Consultas SQL utilizadas

- **Lectura con JOIN y cursor:**

```sql
SELECT p.nombre, p.continente, p.poblacion,
       pi.pib_2019, pi.pib_2020
FROM paises p
JOIN paises_pib pi ON p.nombre = pi.nombre
ORDER BY p.nombre
```

- **Inserción en creación:** `INSERT INTO paises`, `INSERT INTO paises_pib`, `INSERT INTO paises_data_web ... ON CONFLICT (nombre_pais) DO UPDATE`.
- **Eliminación:** `DELETE FROM paises_pib`, `DELETE FROM paises`, y upsert en `paises_data_web`.
- **Verificación previa al borrar:** `SELECT nombre FROM paises WHERE nombre = $1`.

### Tablas PostgreSQL referenciadas en el código

| Tabla | Campos usados en el código | Rol |
|-------|---------------------------|-----|
| `paises` | `nombre`, `continente`, `poblacion` | Datos generales del país |
| `paises_pib` | `nombre`, `pib_2019`, `pib_2020` | PIB asociado al país (relación por `nombre`) |
| `paises_data_web` | `nombre_pais`, `accion` | Registro de acciones desde la web (`1` = alta, `0` = baja) |

> El repositorio **no incluye scripts SQL** de creación de esquema. La base de datos debe existir previamente (nombre sugerido en `.envExample`: `evaluacion_modulo7`).

### Interfaz web (`public/`)

- Listado paginado de países (selector de registros por página: 5, 10, 20).
- Botones **Buscar** y **Siguiente** para navegar con `offset`.
- Formulario para **agregar** país (nombre, continente, población, PIB 2019 y 2020).
- Formulario para **eliminar** país por nombre (con confirmación).
- Mensajes de éxito/error en la interfaz.

### Servidor (`server.js`)

- Carga de variables con `dotenv`.
- Middleware: `cors`, `express.json`, archivos estáticos desde `public/`.
- Puerto configurable: `process.env.PORT` o `3000` por defecto.

## Conceptos aplicados

| Concepto | Cómo aparece en el proyecto |
|----------|----------------------------|
| Acceso a datos | Driver `pg` y pool en `db/pool.js` |
| CRUD | GET (listar), POST (crear), DELETE (eliminar); no hay endpoint PUT/PATCH |
| SQL nativo | Consultas escritas en el controlador, sin ORM |
| Relaciones | `JOIN` entre `paises` y `paises_pib`; operaciones coordinadas en varias tablas |
| Transacciones | `BEGIN` / `COMMIT` / `ROLLBACK` en create y delete |
| Cursores | `pg-cursor` para leer bloques con `limit` y `offset` |
| Upsert | `ON CONFLICT (nombre_pais) DO UPDATE` en `paises_data_web` |
| API backend | Rutas Express en `routes/paisesRoutes.js` |
| Validación | Campos requeridos en POST; comprobación de existencia en DELETE |
| Manejo de errores | Respuestas JSON `{ ok, mensaje }` y códigos HTTP 400, 404, 409, 500 |

## Estructura del proyecto

```
ejercicio_08_/
├── controllers/
│   └── paisesController.js    # Lógica SQL y respuestas HTTP
├── db/
│   └── pool.js                # Pool de conexiones PostgreSQL
├── public/
│   ├── index.html             # Interfaz de administración
│   └── js/
│       └── app.js             # Consumo de la API con fetch
├── routes/
│   └── paisesRoutes.js        # Definición de rutas /api/paises
├── .envExample                # Plantilla de variables de entorno
├── package.json
├── package-lock.json
└── server.js                  # Punto de entrada de la aplicación
```

## Instalación y ejecución

### Requisitos previos

- [Node.js](https://nodejs.org/) instalado (compatible con módulos ES).
- PostgreSQL en ejecución con la base de datos y tablas requeridas (`paises`, `paises_pib`, `paises_data_web`).

### Pasos

1. Clonar el repositorio:

```bash
git clone [PEGAR_URL_GITHUB_AQUI]
cd ejercicio_08_
```

2. Instalar dependencias:

```bash
npm install
```

3. Configurar variables de entorno:

```bash
cp .envExample .env
```

Editar `.env` con los valores reales de tu instancia PostgreSQL (sin subir `.env` al repositorio).

4. Iniciar la aplicación:

```bash
npm start
```

Para desarrollo con recarga automática:

```bash
npm run dev
```

5. Abrir en el navegador:

```
http://localhost:3000
```

(El puerto depende de la variable `PORT` configurada en `.env`.)

## Scripts disponibles

| Script | Comando | Descripción |
|--------|---------|-------------|
| `start` | `node server.js` | Inicia el servidor en producción o entrega |
| `dev` | `nodemon server.js` | Inicia el servidor con recarga automática |

## Variables de entorno

Definidas en `.envExample` (copiar a `.env` y completar con valores locales):

| Variable | Ejemplo en plantilla | Descripción |
|----------|---------------------|-------------|
| `DB_HOST` | `localhost` | Host del servidor PostgreSQL |
| `DB_PORT` | `5432` | Puerto de PostgreSQL |
| `DB_USER` | `postgres` | Usuario de la base de datos |
| `DB_PASSWORD` | `tu_contraseña_aqui` | Contraseña del usuario (no commitear valores reales) |
| `DB_NAME` | `evaluacion_modulo7` | Nombre de la base de datos |
| `PORT` | `3000` | Puerto HTTP del servidor Express |

El pool en `db/pool.js` usa estas variables y define además `max: 10` e `idleTimeoutMillis: 30000` en código.

## Evidencia educativa

Este ejercicio demuestra, dentro del **Módulo 07 — Acceso a datos en aplicaciones Node**, la integración práctica entre:

- Un servidor **Express** que expone una API REST.
- Una base **PostgreSQL** consultada con **SQL directo** y el ecosistema `pg`.
- Patrones de acceso a datos relevantes para perfiles junior: pool de conexiones, consultas parametrizadas, joins, transacciones, cursores para paginación y manejo básico de errores de base de datos.
- Un cliente web mínimo que consume la API, útil para evaluación académica y portafolio.

Sirve como evidencia de capacidad para construir un backend con persistencia relacional sin depender de un ORM, alineado con objetivos de bootcamp fullstack junior.

## Autor

Proyecto desarrollado como práctica educativa del bootcamp Fullstack.

## Repositorio GitHub

Repositorio:  
[node-postgresql-relaciones-orm](https://github.com/regueira2010/node-postgresql-relaciones-orm.git)
