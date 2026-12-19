# Guía de Pruebas

Las pruebas utilizan el runner nativo de Node.js (`node:test` + `node:assert/strict`) ejecutado con `tsx` y `app.request()` en memoria, sin dependencias extra ni puertos abiertos.

---

## 1. Estrategia Híbrida

La suite se divide según el alcance de cada prueba:

```text
src/modules/<recurso>/
└── <recurso>.test.ts       # Pruebas co-ubicadas del dominio (CRUD, reglas, OpenAPI)

tests/
├── setup.ts                # Precarga del entorno de pruebas (NODE_ENV=test)
├── app.test.ts             # Healthcheck (/health), Scalar/OpenAPI, estáticos y 404 global
├── env.test.ts             # Validación de variables de entorno (parseEnv)
└── error-handler.test.ts   # Manejo de AppException, HTTPException, requestTimeout (408) y errores 5xx
```

- **Módulos autocontenidos:** cada dominio incluye su propio `<recurso>.test.ts`. Si eliminas o reemplazas `src/modules/items/`, sus pruebas se eliminan con él sin romper `tests/`.
- **Compilación limpia:** `tsconfig.build.json` excluye `src/**/*.test.ts` y `tests/`, por lo que ningún archivo de prueba llega a `dist/`.

---

## 2. Entorno de Pruebas (`.env.test` y `tests/setup.ts`)

`pnpm test` **no** lee tu archivo `.env` de desarrollo para evitar ejecutar pruebas con `NODE_ENV=development` o contra una base de datos de desarrollo. Tampoco inyecta valores por defecto ocultos: todas las variables obligatorias de `src/env.ts` deben existir en `.env.test` (en local) o en el entorno del sistema (en CI).

Antes de ejecutar cualquier archivo de test, `--import ./tests/setup.ts`:

1. Carga `.env.test` si existe en tu máquina local (ignorado por `.gitignore`).
2. Verifica que, si `NODE_ENV` está definido, su valor sea exactamente `"test"` (deteniendo la ejecución si copiaste `.env.example` y olvidaste cambiar `NODE_ENV=development`).
3. Delega la validación estricta de `PORT`, `NODE_ENV`, `CORS_ORIGIN` y demás variables a `src/env.ts`.
4. Con `NODE_ENV=test`, `LOG_LEVEL` toma por defecto `"silent"`, silenciando automáticamente el logger de Pino para mantener limpia la salida de consola.

Ejemplo mínimo de `.env.test`:

```env
PORT=8001
NODE_ENV=test
CORS_ORIGIN=*
```

> **Al escalar el proyecto:** cuando agregues nuevas variables obligatorias en `src/env.ts` (por ejemplo `DATABASE_URL` o `JWT_SECRET`), agrégalas también en `.env.example` y configúralas con valores de pruebas en tu `.env.test` local (y en las variables de tu pipeline de CI).

---

## 3. Comandos de Ejecución

### Ejecutar todo el proyecto

```bash
pnpm test
```

### Ejecutar solo un módulo o archivo

```bash
pnpm test src/modules/items/items.test.ts
```

### Ejecutar solo una carpeta

```bash
pnpm test tests/
```

### Filtrar por nombre de suite o caso de prueba

```bash
pnpm test --test-name-pattern="duplicado"
```

### Modo watch (re-ejecuta al guardar cambios)

```bash
pnpm test --watch src/modules/items/items.test.ts
```
