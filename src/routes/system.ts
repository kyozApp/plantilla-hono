import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import * as v from "valibot";

export const healthSchema = {
	response: v.object({
		status: v.literal("ok"),
		uptime: v.pipe(
			v.number(),
			v.description("Tiempo activo del proceso en segundos."),
			v.examples([123.45]),
		),
		timestamp: v.pipe(
			v.string(),
			v.isoTimestamp(),
			v.description(
				"Fecha y hora actual del servidor en formato ISO 8601 UTC.",
			),
			v.examples(["2026-12-18T15:00:00.000Z"]),
		),
	}),
};

export const systemRouter = new Hono().get(
	"/health",
	defineHandler(healthSchema)(() => ({
		status: "ok" as const,
		uptime: process.uptime(),
		timestamp: new Date().toISOString(),
	})),
);
