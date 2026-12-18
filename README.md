# ⚡ Plantilla Hono

Plantilla base de desarrollo rápido para APIs REST modernas en **Node.js**, construida sobre **Hono v5**, **TypeScript**, **Valibot**, **Scalar (OpenAPI 3.1)** y **Biome**.

Sigue una **Arquitectura Modular (Feature-Based)** orientada a dominios, con validación declarativa (`defineHandler`), fuente única de verdad con Valibot y contrato uniforme de respuestas. Consulta [ARCHITECTURE.md](ARCHITECTURE.md) para ver en detalle todas las convenciones y cómo escalar el proyecto.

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
```

### 3. Personalizar la plantilla

1. En **`package.json`**, actualiza el campo `"name"` con el nombre de tu proyecto.
2. En **`.env`**, actualiza `PORT`, `NODE_ENV` y `CORS_ORIGIN`.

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

| Comando            | Descripción                                         |
| ------------------ | --------------------------------------------------- |
| `pnpm dev`         | Inicia el servidor en modo watch con `.env`.        |
| `pnpm build`       | Compila TypeScript en `dist/`.                      |
| `pnpm start`       | Ejecuta el servidor compilado (`dist/index.js`).    |
| `pnpm typecheck`   | Verifica tipos de TypeScript sin emitir archivos.   |
| `pnpm biome:check` | Ejecuta linter y verificación de formato con Biome. |
| `pnpm biome:fix`   | Corrige formato y problemas automáticos con Biome.  |

---

## 📄 Licencia

Este proyecto se distribuye bajo la licencia [MIT](LICENSE).
