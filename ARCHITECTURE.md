# Arquitectura y Convenciones

Este documento describe la arquitectura, nomenclatura y reglas de diseño de **Plantilla Hono** para mantener consistencia al crear módulos nuevos y escalar el proyecto.

---

## 1. Estilo Arquitectónico

La plantilla implementa una **Arquitectura Modular Monolítica (Feature-Based)** con separación estricta de responsabilidades dentro de cada módulo, alineada con las buenas prácticas oficiales de **Hono v5** y **Valibot**:

- **Infraestructura transversal en `src/`:** arranque, composición HTTP, middlewares, utilidades y OpenAPI.
- **Dominios aislados en `src/modules/<recurso>/`:** cada recurso agrupa su esquema, errores, servicio, rutas y documentación en una sola carpeta.
- **Fuente única de verdad (_Single Source of Truth_):**
  - `*.schema.ts` define validación en tiempo de ejecución, tipos TypeScript (`Input`/`Output`) y esquemas OpenAPI 3.1.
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
│   └── valibot.ts
├── middlewares/
│   ├── index.ts
│   ├── error-handler.ts
│   ├── not-found.ts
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
        └── items.docs.ts
```

| Ruta                     | Responsabilidad                                                                                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/index.ts`           | Inicia el servidor HTTP (`@hono/node-server`) y gestiona el apagado limpio (`SIGINT`/`SIGTERM` con `Symbol.asyncDispose`).                                              |
| `src/app.ts`             | Orquestador puro de la instancia de Hono: configura Valibot, middlewares, archivos estáticos (`/static/*`), rutas, Scalar (`/docs`) y manejadores de `404` / `onError`. |
| `src/env.ts`             | Valida y tipa `process.env` al arrancar usando Valibot. Si falta o falla alguna variable, detiene el proceso de inmediato.                                              |
| `src/lib/`               | Piezas transversales reutilizables sin lógica de negocio (`AppException`, `configureValibot`).                                                                          |
| `src/middlewares/`       | Middlewares globales (`index.ts`) y especializados en archivos separados (`error-handler.ts`, `not-found.ts`, `timeout.ts`).                                            |
| `src/routes/`            | Montaje de rutas del sistema (`system.ts`: `/`, `/health`) y agrupación de módulos de la API (`index.ts` montado en `/api/v1`).                                         |
| `src/docs/`              | Documento OpenAPI 3.1 servido con `Scalar.serve` (`index.ts`) y traductores Valibot/AppException → OpenAPI (`schema.ts`).                                               |
| `src/modules/<recurso>/` | Módulos de negocio independientes.                                                                                                                                      |

---

## 3. Anatomía y Nomenclatura de un Módulo

Cada módulo vive en `src/modules/<recurso>/` en **plural y kebab-case** (ej. `items`, `user-profiles`) y contiene 5 archivos con roles fijos:

```text
src/modules/<recurso>/
├── <recurso>.schema.ts   # Contratos Valibot (entrada/salida) y tipos inferidos
├── <recurso>.errors.ts   # Fábricas de AppException del dominio
├── <recurso>.service.ts  # Lógica de negocio y persistencia
├── <recurso>.routes.ts   # Endpoints HTTP con defineHandler()
└── <recurso>.docs.ts     # Paths OpenAPI 3.1 del recurso
```

### Reglas por archivo

1. **`<recurso>.schema.ts`**
   - Se divide en secciones claras: `ESQUEMAS BASE` (uso interno sin `export`), `LECTURA`, `ESCRITURA` y `TIPOS INFERIDOS`.
   - Cada endpoint exporta un objeto compatible con `defineHandler()` (`param`, `query`, `json`, `response`).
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

5. **`<recurso>.docs.ts`**
   - Exporta `<recurso>OpenApiPaths` y se registra en `src/docs/index.ts`.
   - Nunca duplica mensajes, códigos ni campos manualmente:
     - Entradas y salidas → desde `<recurso>.schema.ts` (`toOpenApiSchema`, `toOpenApiParameters`, `toOpenApiResponse`).
     - Errores de negocio (`404`, `409`, etc.) → desde `<recurso>.errors.ts` (`toOpenApiError`).
     - Errores de validación (`400`) → referencia global `openApiValidationErrorRef` (`$ref: "#/components/responses/ValidationError"`).

---

## 4. Contrato Uniforme de Respuestas y Errores

Toda respuesta de la API (éxito o error) mantiene siempre los mismos **6 campos**:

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

| Tipo                                                                        | `success` | `data`           | `error`                                              | `console.error` |
| --------------------------------------------------------------------------- | --------- | ---------------- | ---------------------------------------------------- | --------------- |
| **Éxito (`2xx`)**                                                           | `true`    | Payload o `null` | `null`                                               | No              |
| **Error de validación (`400`)**                                             | `false`   | `null`           | `{ requestId: null, detail: [{ field?, message }] }` | No              |
| **Error controlado (`4xx`: negocio, `404`, `408`, JSON/FormData inválido)** | `false`   | `null`           | `{ requestId: null, detail: null }`                  | No              |
| **Error interno del servidor (`500`)**                                      | `false`   | `null`           | `{ requestId: "<uuid>", detail: null }`              | Sí              |

- En `NODE_ENV=production`, los errores `500` inesperados ocultan el detalle interno (`err.message`) y devuelven un mensaje genérico junto al `requestId` para rastrearlo en logs.

---

## 5. Convenciones de Estilo e Idioma

- **Funciones:** preferir _arrow functions_ (`const fn = () => {}`).
- **Idioma:**
  - Respuestas al cliente, mensajes de validación Valibot y documentación OpenAPI/Scalar → **español**.
  - Logs internos de consola (`console.log` / `console.error`) y errores de `src/env.ts` → **inglés**.
- **Formato y linting:** gestionado exclusivamente por **Biome** (`pnpm biome:check` / `pnpm biome:fix`).

---

## 6. Cómo Escalar la Plantilla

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
  - Si `*.routes.ts` crece demasiado, extraer los handlers a `<recurso>.handlers.ts` usando `createFactory()` de Hono v5.
- **Tareas programadas (Cron / Jobs):**
  - Crear `src/jobs/` e iniciar/detener los jobs desde `src/index.ts` (nunca desde `src/app.ts`, para no dispararlos al importar `app` en pruebas).
- **Configuración extendida:**
  - Si crecen los archivos de configuración (constantes globales, correo, almacenamiento, rate limit), agruparlos en `src/config/`.
