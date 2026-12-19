# ⚡ Plantilla Hono

Plantilla base de desarrollo rápido para APIs REST modernas en **Node.js**, construida sobre **Hono**, **TypeScript**, **Valibot**, **Pino**, **Scalar (OpenAPI)** y **Biome**.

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
2. Configura tus variables de entorno en `.env` y `.env.test` (usa `NODE_ENV=test` en `.env.test`; ambos están ignorados en `.gitignore`).

### 4. Iniciar en desarrollo

```bash
pnpm dev
```

- Documentación interactiva (Scalar): `http://localhost:8001/docs`
- Estado del servidor: `http://localhost:8001/health`

---

## 🛠️ Scripts Disponibles

| Comando            | Descripción                                                            |
| ------------------ | ---------------------------------------------------------------------- |
| `pnpm dev`         | Inicia el servidor en modo watch con `.env`.                           |
| `pnpm clean`       | Elimina la carpeta compilada `dist/`.                                  |
| `pnpm build`       | Limpia `dist/` y compila `src/` usando `tsconfig.build.json`.          |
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
