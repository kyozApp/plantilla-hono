import { Hono } from "hono";
import { defineHandler } from "hono/handler";

export const systemRouter = new Hono()
	.get("/", (c) =>
		c.text("API en ejecución. Documentación disponible en /docs"),
	)
	.get(
		"/health",
		defineHandler(() => ({
			status: "ok",
			uptime: process.uptime(),
			timestamp: new Date().toISOString(),
		})),
	);
