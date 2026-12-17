import { Hono } from "hono";
import { cors } from "hono/cors";

import { env } from "./env.js";

const app = new Hono();

app.use("*", cors({ origin: env.CORS_ORIGIN }));

app.get("/", (c) => {
	return c.text("Hello Hono!");
});

export default app;
