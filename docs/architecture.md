# Arquitectura y Convenciones

Este documento describe la arquitectura, nomenclatura y reglas de diseño de **Plantilla Hono** para mantener consistencia al crear módulos nuevos y escalar el proyecto.

---

## 1. Estilo Arquitectónico

La plantilla implementa una **Arquitectura Modular Monolítica (Feature-Based)** con separación estricta de responsabilidades dentro de cada módulo, alineada con las buenas prácticas oficiales de **Hono**, **Valibot** y **Scalar**:

- **Infraestructura transversal en `src/`:** arranque, composición HTTP, middlewares, utilidades y OpenAPI.
- **Dominios aislados en `src/modules/<recurso>/`:** cada recurso agrupa su esquema, errores, servicio, rutas, documentación y pruebas (`*.test.ts`) en una sola carpeta.
- **Pruebas transversales en `tests/`:** setup del entorno de pruebas y tests de infraestructura global (`/health`, `/docs`, estáticos, `env`, `error-handler`) con `node:test` y `app.request()`, excluidos junto con `src/**/*.test.ts` de la compilación de producción (`tsconfig.build.json`).
- **Fuente única de verdad (_Single Source of Truth_):**
  - `*.schema.ts` define validación en tiempo de ejecución, tipos TypeScript (`Input`/`Output`) y esquemas OpenAPI 3.1 (`target: "draft-2020-12"` en `@valibot/to-json-schema`).
  - `*.errors.ts` define los errores de negocio usados tanto en tiempo de ejecución (`throw`) como en la documentación OpenAPI (`toOpenApiError`).
- **Responsabilidad única por archivo:** cada archivo cumple un único rol y no mezcla lógica de otras capas.

---

## 2. Estructura y Capas de la Aplicación

```text
src/
├── index.ts
├── app.ts
├── env.ts
├── docs/
│   ├── index.ts
│   └── schema.ts
├── lib/
│   ├── app-exception.ts
│   ├── logger.ts
│   └── valibot.ts
├── middlewares/
│   ├── index.ts
│   ├── error-handler.ts
│   ├── not-found.ts
│   ├── request-logger.ts
│   ├── static.ts
│   └── timeout.ts
├── routes/
│   ├── index.ts
│   └── system.ts
└── modules/
    └── items/
        ├── items.schema.ts
        ├── items.errors.ts
        ├── items.service.ts
        ├── items.routes.ts
        ├── items.docs.ts
        └── items.test.ts
tests/
├── setup.ts
├── app.test.ts
├── env.test.ts
└── error-handler.test.ts
```

| Ruta                     | Responsabilidad                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/index.ts`           | Inicia el servidor HTTP (`@hono/node-server`), captura errores de arranque (`server.on("error")`), excepciones/rechazos fatales (`uncaughtException`/`unhandledRejection`) y gestiona el apagado limpio (`SIGINT`/`SIGTERM` con `Symbol.asyncDispose` y `logger.flush` antes de salir).                                                                                                                                                                                                           |
| `src/app.ts`             | Exporta la fábrica `createApp()` (y la instancia por defecto `app`): configura Valibot, middlewares globales, estáticos (`registerStaticFiles`), rutas, Scalar (`/docs` según `ENABLE_DOCS`) y manejadores `404` / `onError`.                                                                                                                                                                                                                                                                     |
| `src/env.ts`             | Valida y tipa `process.env` al arrancar usando Valibot (`PORT`, `NODE_ENV` y `CORS_ORIGIN` obligatorios; orígenes CORS HTTP/HTTPS estrictos; bloqueo de `CORS_ORIGIN=*` en producción; `ENABLE_DOCS` y `LOG_LEVEL` opcionales).                                                                                                                                                                                                                                                                   |
| `src/lib/`               | Piezas transversales reutilizables sin lógica de negocio (`AppException`, `logger` estructurado con Pino y `configureValibot`).                                                                                                                                                                                                                                                                                                                                                                   |
| `src/middlewares/`       | Middlewares globales (`index.ts`) y especializados en archivos separados (`error-handler.ts`, `not-found.ts`, `request-logger.ts`, `static.ts`, `timeout.ts`). `request-logger.ts` adjunta un child logger con `requestId` en `c.get("logger")` (JSON puro en producción, `pino-pretty` en dev, silencioso en test). `static.ts` solo monta `/static/*` si existe `static/` en la raíz, bloqueando archivos ocultos y enviando `Cross-Origin-Resource-Policy: cross-origin` para assets públicos. |
| `src/routes/`            | Montaje de rutas del sistema (`system.ts`: `/health` validado con Valibot) y agrupación de módulos de la API (`index.ts` montado en `/api/v1`).                                                                                                                                                                                                                                                                                                                                                   |
| `src/docs/`              | Documento OpenAPI 3.1 servido con `Scalar.serve` (`index.ts`, con `localization: { locale: "es" }` y `hideModels: true`) y traductores Valibot/AppException → OpenAPI 3.1 (`schema.ts` con `target: "draft-2020-12"`).                                                                                                                                                                                                                                                                            |
| `src/modules/<recurso>/` | Módulos de negocio independientes (incluyendo sus propias pruebas `<recurso>.test.ts`).                                                                                                                                                                                                                                                                                                                                                                                                           |
| `tests/`                 | Setup del entorno de pruebas (`setup.ts`) y pruebas transversales de infraestructura (`node:test`).                                                                                                                                                                                                                                                                                                                                                                                               |

---

## 3. Anatomía y Nomenclatura de un Módulo

Cada módulo vive en `src/modules/<recurso>/` en **plural y kebab-case** (ej. `items`, `user-profiles`) y contiene 6 archivos con roles fijos:

```text
src/modules/<recurso>/
├── <recurso>.schema.ts   # Contratos Valibot (entrada/salida) y tipos inferidos
├── <recurso>.errors.ts   # Fábricas de AppException del dominio
├── <recurso>.service.ts  # Lógica de negocio y persistencia
├── <recurso>.routes.ts   # Endpoints HTTP con defineHandler()
├── <recurso>.docs.ts     # Paths OpenAPI 3.1 del recurso
└── <recurso>.test.ts     # Pruebas del módulo con node:test (excluido del build)
```

### Reglas por archivo

1. **`<recurso>.schema.ts`**
   - Se divide en secciones claras: `ESQUEMAS BASE` (uso interno sin `export`), `LECTURA`, `ESCRITURA` y `TIPOS INFERIDOS`.
   - Cada endpoint exporta un objeto compatible con `defineHandler()` (`param`, `query`, `json`, `response`).
   - En `PATCH`, los campos opcionales limpiables aceptan `v.nullish(...)` para permitir borrar su valor enviando `null` explícitamente.
   - En `response`:
     - Los campos de contrato de máquina (`success`, `code`, `statusCode`) usan `v.literal(...)`.
     - El campo humano `message` usa `v.pipe(v.string(), v.examples(["..."]))` para mostrar ejemplos reales en Scalar sin romper el servidor ante cambios de redacción o mensajes dinámicos.
   - Los tipos de entrada y salida se infieren directamente desde los esquemas:

     ```ts
     export type CreateItemInput = v.InferOutput<typeof createItemSchema.json>;
     export type CreateItemOutput = v.InferOutput<typeof createItemSchema.response>["data"];
     ```

2. **`<recurso>.errors.ts`**
   - Exporta funciones fábrica que devuelven `new AppException(status, { code, message })`.
   - Solo define los datos del error de dominio (`status`, `code`, `message`), nunca el sobre JSON HTTP.

3. **`<recurso>.service.ts`**
   - Organizado en `LECTURA` y `ESCRITURA`.
   - Cada función recibe sus tipos `*Input` y devuelve exactamente su tipo `*Output` (o `Promise<*Output>` cuando consulta BD/servicios externos).
   - Para errores esperados de negocio lanza `throw <recurso>Errors.<error>()` (nunca `return`), permitiendo reutilizar servicios entre sí y manteniendo limpio el tipado de `defineHandler`.

4. **`<recurso>.routes.ts`**
   - Instancia `new Hono()` encadenando rutas organizadas en `LECTURA` y `ESCRITURA`.
   - Usa `defineHandler(<endpoint>Schema)(...)` de `hono/handler` y devuelve objetos planos validados automáticamente contra `response`.
   - Los middlewares específicos de una ruta (ej. `requestTimeout(5_000)` o autenticación) se colocan directamente junto al handler dentro de `defineHandler`.
   - **Nota sobre `requestTimeout`:** el middleware global aplica `10_000 ms` a `/api/*`. Un `requestTimeout` por ruta solo puede **acortar** ese límite (ej. `5_000 ms`); si una ruta necesita un límite mayor al global, se debe mover o ajustar el timeout global para excluirla.

5. **`<recurso>.docs.ts`**
   - Exporta `<recurso>OpenApiPaths` y se registra en `src/docs/index.ts`.
   - Nunca duplica mensajes, códigos ni campos manualmente:
     - Entradas y salidas → desde `<recurso>.schema.ts` (`toOpenApiSchema`, `toOpenApiParameters`, `toOpenApiResponse`).
     - Errores de negocio (`404`, `409`, etc.) → desde `<recurso>.errors.ts` (`toOpenApiError`).
     - Errores de validación (`400`) → referencia global `openApiValidationErrorRef` (`$ref: "#/components/responses/ValidationError"`).

6. **`<recurso>.test.ts`**
   - Pruebas co-ubicadas del dominio (CRUD, reglas de negocio, validaciones y registro OpenAPI del módulo) usando `node:test` y `app.request()`.
   - Al vivir dentro de la carpeta del módulo, eliminar o reemplazar un módulo elimina también sus pruebas sin romper los tests transversales de `tests/`.
   - Excluido automáticamente del compilado de producción mediante `tsconfig.build.json`. Consulta [testing.md](testing.md) para ver comandos y uso de `.env.test`.

---

## 4. Contrato Uniforme de Respuestas y Errores

Toda respuesta bajo `/api/*` y cualquier error de la aplicación (incluyendo `404` global) mantiene siempre los mismos **6 campos** (el healthcheck `/health` responde en formato JSON plano ligero):

```json
{
	"success": true,
	"message": "Detalles del ítem.",
	"code": "ITEM_FOUND",
	"statusCode": 200,
	"data": { "...": "..." },
	"error": null
}
```

### Reglas de éxito y error

| Tipo                                                                                               | `success` | `data`           | `error`                                              | `logger.error` |
| -------------------------------------------------------------------------------------------------- | --------- | ---------------- | ---------------------------------------------------- | -------------- |
| **Éxito (`2xx`)**                                                                                  | `true`    | Payload o `null` | `null`                                               | No             |
| **Error de validación (`400`)**                                                                    | `false`   | `null`           | `{ requestId: null, detail: [{ field?, message }] }` | No             |
| **Error controlado (`4xx`: `AppException`, `HTTPException` de Hono, `404`, `408`, body inválido)** | `false`   | `null`           | `{ requestId: null, detail: null }`                  | No             |
| **Error del servidor (`5xx`: `AppException >= 500`, `HTTPException >= 500`, error inesperado)**    | `false`   | `null`           | `{ requestId: "<uuid>", detail: null }`              | Sí             |

- En `NODE_ENV=production`, los errores `5xx` inesperados y `HTTPException >= 500` ocultan el detalle interno (`err.message`) y devuelven un mensaje genérico junto al `requestId` para rastrearlo en logs.
- En `HTTPException` genéricos de Hono (ej. `bearerAuth`, `jwt`, `methodNotAllowed`), se preservan las cabeceras de protocolo (`WWW-Authenticate`, `Retry-After`, `Allow`) si vienen en `err.res`.

---

## 5. Logging Estructurado (Pino)

La aplicación usa **Pino** (`src/lib/logger.ts`) con formato adaptado al entorno: JSON puro en una línea (UTC) en `production` (listo para `systemd`/`journalctl`), `pino-pretty` en hora local en `development` y `silent` en `test`. Dentro de rutas HTTP usa `c.get("logger")` (incluye `requestId` automáticamente); en servicios, Prisma o workers importa `logger` desde `src/lib/logger.ts`.

| Nivel    | Cuándo usarlo                                                    | Por defecto en |
| -------- | ---------------------------------------------------------------- | -------------- |
| `fatal`  | Error irrecuperable que detiene el proceso (`process.exit(1)`).  | —              |
| `error`  | Fallos del servidor (`5xx`), errores de BD o servicios externos. | —              |
| `warn`   | Respuestas `4xx` o situaciones anómalas recuperables.            | —              |
| `info`   | Eventos normales clave (arranque, cierre, requests `2xx`/`3xx`). | `production`   |
| `debug`  | Trazas de depuración y healthchecks `200` (`/health`).           | `development`  |
| `trace`  | Detalle paso a paso muy granular (uso puntual de diagnóstico).   | —              |
| `silent` | Desactiva toda salida de logs.                                   | `test`         |

---

## 6. Convenciones de Estilo e Idioma

- **Funciones:** preferir _arrow functions_ (`const fn = () => {}`).
- **Idioma:**
  - Respuestas al cliente, mensajes de validación Valibot y documentación OpenAPI/Scalar → **español**.
  - Logs internos (`logger` con Pino) y errores de `src/env.ts` → **inglés**.
- **Formato y linting:** gestionado exclusivamente por **Biome** (`pnpm biome:check` / `pnpm biome:fix`).

---

## 7. Cómo Escalar la Plantilla

La plantilla evita carpetas vacías innecesarias. Cuando un proyecto requiera capacidades adicionales, encajan así sin refactorizar lo existente:

- **Base de datos (Prisma):**
  - Crear el cliente singleton en `src/db/prisma.ts` (con `@prisma/adapter-pg` para PostgreSQL) y cerrar la conexión con `await prisma.$disconnect()` dentro de `shutdown` en `src/index.ts`.
  - Consumir `prisma` directamente desde `*.service.ts` (Prisma ya actúa como repositorio tipado, sin capa `repository` redundante), cambiando las funciones a `async` con retorno `Promise<*Output>` y usando `await` en `*.routes.ts`.
- **Operaciones en múltiples tablas o entre módulos:**
  - Un módulo representa un **dominio de negocio**, no necesariamente una tabla 1-a-1 (ej. `orders` agrupa `orders` + `order_items`).
  - La ruta (`*.routes.ts`) siempre llama a una sola función de su propio servicio; ese servicio abre `prisma.$transaction(async (tx) => ...)` y coordina las escrituras en varias tablas o invoca funciones de otro módulo pasándoles `tx`.
  - Mantener las dependencias entre módulos en una sola dirección (evitar dependencias circulares).
- **Rutas privadas y autenticación:**
  - Definir middlewares con `defineMiddleware<{ Variables: { user: AuthUser } }>(...)` de `hono/handler` y pasarlos en `defineHandler(schema)(requireAuth, async (c, { json }) => ...)` para que `c.get("user")` quede tipado solo en rutas protegidas.
  - Si existen variables globales compartidas en toda la app, centralizarlas con `createFactory<AppEnv>()` de `hono/factory` en `src/lib/factory.ts`.
- **Módulos grandes:**
  - Si `*.service.ts` crece demasiado, dividirlo en `services/` por caso de uso (ej. `create-order.service.ts`) o por lectura/escritura (`<recurso>.queries.ts` y `<recurso>.commands.ts`) **solo dentro del módulo que lo necesite**.
  - Si `*.routes.ts` crece demasiado, extraer los handlers a `<recurso>.handlers.ts` usando `defineHandler()` de `hono/handler` directamente (o `factory.defineHandler()` desde `createFactory<AppEnv>()` si comparten variables globales tipadas).
- **Subidas de archivos (`multipart/form-data`) y `bodyLimit`:**
  - Aplicar `bodyLimit({ maxSize })` de `hono/body-limit` directamente en las rutas de subida (junto a `defineHandler({ form: ... })` y esquemas Valibot como `v.file()`, `v.mimeType()` y `v.maxSize()`).
  - No requiere configurar `onError` en `bodyLimit`: `error-handler.ts` ya transforma su `HTTPException(413)` en `413 PAYLOAD_TOO_LARGE` con formato uniforme, y también traduce formularios corruptos a `400 INVALID_FORM_DATA`.
- **Tareas programadas y workers (Cron / Jobs / Workers):**
  - Crear `src/jobs/` o `src/workers/` e iniciar/detener los procesos desde `src/index.ts` (nunca desde `src/app.ts`, para no dispararlos al importar `app` en pruebas).
  - Los errores fatales no capturados (`uncaughtException`/`unhandledRejection`) ya se registran con `logger.fatal` y hacen `logger.flush` antes de cerrar con código `1`.
- **Configuración extendida:**
  - Si crecen los archivos de configuración (constantes globales, correo, almacenamiento, rate limit), agruparlos en `src/config/`.
- **Cliente tipado en monorepo (Hono RPC):**
  - Como los routers ya están encadenados, si en un monorepo TypeScript deseas usar `hc<AppType>` de `hono/client`, solo encadena `const routes = app.route("/", systemRouter).route("/api/v1", router)` y exporta `export type AppType = typeof routes` desde `src/app.ts`.

---

## 8. Decisiones Intencionales de la Plantilla

Esta plantilla está diseñada como una **base lista para usar y escalar** a distintos tipos de backend (endpoints sin BD, Prisma, workers, subidas `multipart/form-data`, etc.) con el stack más moderno disponible. Las siguientes decisiones son intencionales y **no deben tratarse como omisiones o código muerto**:

- **Sin `bodyLimit` global por defecto:** no se registra `bodyLimit` en `src/middlewares/index.ts` para no bloquear ni interferir con proyectos que incorporen subidas de archivos grandes (`multipart/form-data`). Cuando se necesite, se agrega por ruta o globalmente y `error-handler.ts` ya soporta `413 PAYLOAD_TOO_LARGE` de fábrica.
- **Infraestructura preparada para escalar:**
  - `components.securitySchemes.bearerAuth` en `src/docs/index.ts` queda predefinido para referenciarlo en OpenAPI en cuanto existan rutas autenticadas.
  - Los códigos en `HTTP_EXCEPTION_DEFAULTS` (`401`, `403`, `413`, `429`, `503`, etc.) en `src/middlewares/error-handler.ts` existen para que los middlewares oficiales de Hono (`bearerAuth`, `bodyLimit`, `csrf`, etc.) respondan con el contrato uniforme sin configuración extra.
  - `REDACTED_FIELDS` en `src/lib/logger.ts` incluye rutas comunes y anidadas (`headers`, `*.headers`, `apiKey`, `x-api-key`) para proteger logs al incorporar clientes HTTP o autenticación.
- **Módulo `src/modules/items/` desechable:** su `Map` en memoria y dato semilla existen únicamente como referencia funcional del patrón CRUD completo; está pensado para eliminarse o reemplazarse al iniciar un proyecto real.
- **Instancia por defecto + fábrica en `src/app.ts`:** exportar `createApp()` junto a `export default app` simplifica el uso en `src/index.ts` y tests, manteniendo la creación aislada disponible para pruebas parametrizadas.
- **Validación estricta (_fail-fast_) en `src/env.ts`:** las variables opcionales (`ENABLE_DOCS`, `LOG_LEVEL`) deben omitirse si no se usan; cadenas vacías (`VAR=`) fallan explícitamente al arrancar.
- **Stack moderno fijado:** el proyecto fija versiones actuales (`Node 26` vía `devEngines` con `onFail: "download"`, `TypeScript 7`, `Hono 5`, `Valibot`, `Pino 10`, `Scalar.serve`, `Biome 2.6`, `pnpm 12`) y utiliza APIs nativas modernas (`Symbol.asyncDispose`, `URL.parse`, `process.loadEnvFile`, `import.meta.dirname`). `@scalar/hono-api-reference` sirve su interfaz usando el CDN oficial por defecto.
