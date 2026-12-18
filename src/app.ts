import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";

import { docsRouter } from "./docs/index.js";
import { configureValibot } from "./lib/valibot.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { registerMiddlewares } from "./middlewares/index.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { router } from "./routes/index.js";
import { systemRouter } from "./routes/system.js";

configureValibot();

const app = new Hono();

registerMiddlewares(app);

app.use("/static/*", serveStatic({ root: "./" }));

app.route("/", systemRouter);
app.route("/api/v1", router);
app.route("/docs", docsRouter);

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default app;
