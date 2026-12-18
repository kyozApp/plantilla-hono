import { Hono } from "hono";

import { docsRouter } from "./docs/index.js";
import { env } from "./env.js";
import { configureValibot } from "./lib/valibot.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { registerMiddlewares } from "./middlewares/index.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { registerStaticFiles } from "./middlewares/static.js";
import { router } from "./routes/index.js";
import { systemRouter } from "./routes/system.js";

configureValibot();

const app = new Hono();

registerMiddlewares(app);
registerStaticFiles(app);

app.route("/", systemRouter);
app.route("/api/v1", router);

if (env.ENABLE_DOCS) {
	app.route("/docs", docsRouter);
}

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default app;
