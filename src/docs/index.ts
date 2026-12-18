import { Scalar } from "@scalar/hono-api-reference";
import type { Hono } from "hono";

import { itemsOpenApiPaths } from "../modules/items/items.docs.js";

const SCALAR_CUSTOM_CSS = `
	.light-mode {
		--scalar-color-1: #0f172a;
		--scalar-color-2: #475569;
		--scalar-color-3: #64748b;
		--scalar-color-accent: #2563eb;
		--scalar-background-1: #f8fafc;
		--scalar-background-2: #f1f5f9;
		--scalar-background-3: #e2e8f0;
		--scalar-border-color: #e2e8f0;
	}

	.dark-mode {
		--scalar-color-1: #f1f5f9;
		--scalar-color-2: #94a3b8;
		--scalar-color-3: #64748b;
		--scalar-color-accent: #3b82f6;
		--scalar-background-1: #0f172a;
		--scalar-background-2: #1e293b;
		--scalar-background-3: #334155;
		--scalar-border-color: #1e293b;
	}

	.scalar-card {
		border-radius: 12px !important;
		box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03) !important;
	}

	.sidebar {
		font-size: 14px !important;
		font-weight: 500 !important;
	}

	body {
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
	}
`;

const openApiDocument = {
	openapi: "3.1.0",
	info: {
		title: "API Backend Hono",
		version: "1.0.0",
		description:
			"API REST moderna construida con Hono v5, TypeScript y Valibot.",
	},
	servers: [
		{
			url: "/",
			description: "Servidor actual",
		},
	],
	components: {
		securitySchemes: {
			bearerAuth: {
				type: "http",
				scheme: "bearer",
				description: "Autenticación con token Bearer. Formato: Bearer {token}",
			},
		},
	},
	paths: {
		"/health": {
			get: {
				summary: "Estado del servidor",
				description: "Verifica que la API esté activa y respondiendo.",
				tags: ["Sistema"],
				responses: {
					"200": {
						description: "Servidor operativo.",
						content: {
							"application/json": {
								schema: {
									type: "object",
									properties: {
										status: { type: "string", examples: ["ok"] },
										uptime: { type: "number" },
										timestamp: { type: "string", format: "date-time" },
									},
									required: ["status", "uptime", "timestamp"],
								},
							},
						},
					},
				},
			},
		},
		...itemsOpenApiPaths,
	},
};

/** Monta el documento OpenAPI 3.1 (/openapi.json) y la interfaz interactiva de Scalar (/docs). */
export const registerDocs = (app: Hono) => {
	app.get("/openapi.json", (c) => c.json(openApiDocument));

	app.get(
		"/docs",
		Scalar({
			url: "/openapi.json",
			theme: "none",
			customCss: SCALAR_CUSTOM_CSS,
		}),
	);
};
