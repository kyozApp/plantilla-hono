import type { Hono } from "hono";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";

import { env } from "../env.js";
import type { Logger } from "../lib/logger.js";
import { requestLogger } from "./request-logger.js";
import { requestTimeout } from "./timeout.js";

type RegisterMiddlewaresOptions = {
	logger?: Logger;
};

/** Registra los middlewares globales y de protección base sobre la instancia de Hono. */
export const registerMiddlewares = (
	app: Hono,
	options: RegisterMiddlewaresOptions = {},
) => {
	// Trazabilidad: asigna un X-Request-Id único por petición
	app.use(requestId());

	// Registro estructurado de peticiones HTTP con requestId (JSON en prod, pretty en dev, silencioso en test)
	app.use(requestLogger(options.logger));

	// Cabeceras HTTP de seguridad (nosniff, HSTS, X-Frame-Options, etc.; permite overrides por ruta)
	app.use(secureHeaders({ overwrite: false }));

	// Políticas de CORS (credentials solo cuando hay orígenes explícitos)
	app.use(
		cors({
			origin: env.CORS_ORIGIN,
			credentials: env.CORS_ORIGIN !== "*",
		}),
	);

	// Tiempo máximo por defecto (10 s) para todas las rutas de la API
	app.use("/api/*", requestTimeout());
};
