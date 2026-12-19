import type { MiddlewareHandler } from "hono";

import { logger as defaultLogger, type Logger } from "../lib/logger.js";

declare module "hono" {
	interface ContextVariableMap {
		logger: Logger;
	}
}

/** Adjunta un child logger con requestId al contexto y registra cada petición HTTP en formato estructurado. */
export const requestLogger =
	(baseLogger: Logger = defaultLogger): MiddlewareHandler =>
	async (c, next) => {
		const requestId = c.get("requestId");
		const reqLogger = requestId ? baseLogger.child({ requestId }) : baseLogger;

		c.set("logger", reqLogger);

		const start = performance.now();
		await next();
		const durationMs = Number((performance.now() - start).toFixed(2));

		const logData = {
			method: c.req.method,
			path: c.req.path,
			status: c.res.status,
			durationMs,
		};

		if (c.res.status >= 500) {
			reqLogger.error(logData, "HTTP request failed");
		} else if (c.res.status >= 400) {
			reqLogger.warn(logData, "HTTP request warning");
		} else if (c.req.path === "/health") {
			reqLogger.debug(logData, "Healthcheck");
		} else {
			reqLogger.info(logData, "HTTP request completed");
		}
	};
