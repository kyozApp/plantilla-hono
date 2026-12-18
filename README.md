# ⚡ Plantilla Hono

Plantilla base de desarrollo rápido para APIs REST modernas en **Node.js**, construida sobre **Hono v5**, **TypeScript**, **Valibot**, **Scalar (OpenAPI 3.1)** y **Biome**.

Sigue una **Arquitectura Modular (Feature-Based)** orientada a dominios, con validación declarativa (`defineHandler`), fuente única de verdad con Valibot (`target: "draft-2020-12"` para OpenAPI 3.1), contrato uniforme de respuestas y pruebas automatizadas con `node:test`.

---

## 🚀 Cómo Usar Esta Plantilla

### 1. Clonar el proyecto con giget

Ejecuta el siguiente comando para descargar una copia limpia sin historial git:

```bash
pnpm dlx giget gh:kyozApp/plantilla-hono mi-api
cd mi-api
```

### 2. Instalar dependencias y configurar entorno

```bash
pnpm i
cp .env.example .env
cp .env.example .env.test
```

### 3. Personalizar la plantilla

1. En **`package.json`**, actualiza el campo `"name"` con el nombre de tu proyecto.
2. Configura tus variables de entorno (`.env` y `.env.test` están ignorados en `.gitignore`; solo `.env.example` se sube a git):
   - **Desarrollo (`pnpm dev`):** usa `.env` (`PORT`, `NODE_ENV=development`, `CORS_ORIGIN` y opcionalmente `ENABLE_DOCS`).
   - **Pruebas (`pnpm test`):** exige `.env.test` (o variables inyectadas en CI) con `NODE_ENV=test`. No lee `.env` para evitar tocar datos de desarrollo.
   - **Producción (`pnpm start`):** exige el `.env` propio del servidor o las variables inyectadas por `systemd` / tu plataforma. Con `NODE_ENV=production`, `CORS_ORIGIN` **no** puede ser `*` (debe ser una lista separada por coma de orígenes HTTP/HTTPS válidos sin barra final ni path) y `ENABLE_DOCS` es `false` por defecto.
3. _(Opcional)_ Si tu API necesita servir archivos públicos locales (logos, PDFs, assets fijos), crea la carpeta **`static/`** en la raíz del proyecto; se servirá automáticamente en `/static/*` bloqueando archivos ocultos. Para archivos subidos por usuarios en producción, usa una carpeta ignorada en `.gitignore` (ej. `uploads/`) o almacenamiento externo (S3 / R2).

### 4. Iniciar en desarrollo

```bash
pnpm dev
```

- API base: `http://localhost:8001/api/v1`
- Documentación interactiva (Scalar): `http://localhost:8001/docs`
- Especificación OpenAPI 3.1: `http://localhost:8001/docs/openapi.json`
- Estado del servidor: `http://localhost:8001/health`

---

## 🛠️ Scripts Disponibles

| Comando            | Descripción                                                            |
| ------------------ | ---------------------------------------------------------------------- |
| `pnpm dev`         | Inicia el servidor en modo watch con `.env`.                           |
| `pnpm build`       | Compila `src/` a `dist/` usando `tsconfig.build.json`.                 |
| `pnpm start`       | Ejecuta el servidor compilado (`dist/index.js`).                       |
| `pnpm test`        | Ejecuta pruebas de módulos (`src/**/*.test.ts`) y globales (`tests/`). |
| `pnpm typecheck`   | Verifica tipos de TypeScript en `src/` y `tests/`.                     |
| `pnpm format`      | Formatea el proyecto con Biome.                                        |
| `pnpm lint`        | Ejecuta el linter de Biome sin modificar archivos.                     |
| `pnpm biome:check` | Ejecuta linter y verificación de formato con Biome.                    |
| `pnpm biome:fix`   | Corrige formato y problemas automáticos con Biome.                     |

---

## 📚 Documentación

- [Arquitectura y convenciones](docs/architecture.md) — estructura modular, contratos, manejo de errores y guía de escalado.
- [Guía de pruebas](docs/testing.md) — estrategia híbrida, configuración de entorno y comandos por módulo o en modo watch.

---

## 📄 Licencia

Este proyecto se distribuye bajo la licencia [MIT](LICENSE).
