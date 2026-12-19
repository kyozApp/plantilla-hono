import { Hono } from "hono";

import { docsRouter } from "./docs/index.js";
import { type Env, env } from "./env.js";
import { logger as defaultLogger, type Logger } from "./lib/logger.js";
import { configureValibot } from "./lib/valibot.js";
import { createErrorHandler } from "./middlewares/error-handler.js";
import { registerMiddlewares } from "./middlewares/index.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { registerStaticFiles } from "./middlewares/static.js";
import { router } from "./routes/index.js";
import { systemRouter } from "./routes/system.js";

type CreateAppOptions = {
	enableDocs?: boolean;
	nodeEnv?: Env["NODE_ENV"];
	logger?: Logger;
};

/** Crea una instancia configurada de Hono (facilita pruebas aisladas y composición). */
export const createApp = (options: CreateAppOptions = {}) => {
	const enableDocs = options.enableDocs ?? env.ENABLE_DOCS;
	const nodeEnv = options.nodeEnv ?? env.NODE_ENV;
	const appLogger = options.logger ?? defaultLogger;

	configureValibot();

	const app = new Hono();

	registerMiddlewares(app, { logger: appLogger });
	registerStaticFiles(app);

	app.route("/", systemRouter);
	app.route("/api/v1", router);

	if (enableDocs) {
		app.route("/docs", docsRouter);
	}

	app.notFound(notFoundHandler);
	app.onError(createErrorHandler(nodeEnv, appLogger));

	return app;
};

const app = createApp();

export default app;
