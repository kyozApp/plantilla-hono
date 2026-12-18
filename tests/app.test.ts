import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Hono } from "hono";

import app from "../src/app.js";
import { registerMiddlewares } from "../src/middlewares/index.js";
import { notFoundHandler } from "../src/middlewares/not-found.js";
import { registerStaticFiles } from "../src/middlewares/static.js";

type ApiErrorResponse = {
	success: boolean;
	message: string;
	code: string;
	statusCode: number;
	data: null;
	error: {
		requestId: string | null;
		detail: Array<{ field?: string; message: string }> | null;
	};
};

describe("Rutas del sistema, documentación y estáticos", () => {
	it("GET /health responde estado operativo", async () => {
		const res = await app.request("/health");
		const body = (await res.json()) as {
			status: string;
			uptime: number;
			timestamp: string;
		};

		assert.equal(res.status, 200);
		assert.equal(
			res.headers.get("cross-origin-resource-policy"),
			"same-origin",
		);
		assert.equal(body.status, "ok");
		assert.equal(typeof body.uptime, "number");
		assert.ok(!Number.isNaN(Date.parse(body.timestamp)));
	});

	it("GET /docs y /docs/openapi.json sirven Scalar y OpenAPI 3.1", async () => {
		const htmlRes = await app.request("/docs");
		const html = await htmlRes.text();

		assert.equal(htmlRes.status, 200);
		assert.match(html, /API Backend Hono — Documentación/);

		const specRes = await app.request("/docs/openapi.json");
		const spec = (await specRes.json()) as {
			openapi: string;
			paths: Record<string, unknown>;
			components: { responses: Record<string, unknown> };
		};

		assert.equal(specRes.status, 200);
		assert.equal(spec.openapi, "3.1.0");
		assert.ok("/health" in spec.paths);
		assert.ok("ValidationError" in spec.components.responses);
	});

	it("sirve archivos públicos y bloquea archivos ocultos cuando existe la carpeta static", async () => {
		const tempStaticDir = mkdtempSync(join(tmpdir(), "plantilla-hono-static-"));

		try {
			writeFileSync(join(tempStaticDir, "hello.txt"), "hola estático");
			writeFileSync(join(tempStaticDir, ".secret"), "oculto");

			const testApp = new Hono();
			registerMiddlewares(testApp);
			registerStaticFiles(testApp, tempStaticDir);
			testApp.notFound(notFoundHandler);

			const publicRes = await testApp.request("/static/hello.txt");
			assert.equal(publicRes.status, 200);
			assert.equal(
				publicRes.headers.get("cross-origin-resource-policy"),
				"cross-origin",
			);
			assert.equal(publicRes.headers.get("x-content-type-options"), "nosniff");
			assert.equal(await publicRes.text(), "hola estático");

			for (const hiddenPath of ["/static/.secret", "/static/%2esecret"]) {
				const res = await testApp.request(hiddenPath);
				const body = (await res.json()) as ApiErrorResponse;

				assert.equal(res.status, 404);
				assert.equal(
					res.headers.get("cross-origin-resource-policy"),
					"same-origin",
				);
				assert.equal(body.success, false);
				assert.equal(body.code, "ROUTE_NOT_FOUND");
				assert.equal(body.statusCode, 404);
			}
		} finally {
			rmSync(tempStaticDir, { recursive: true, force: true });
		}
	});

	it("devuelve 404 uniforme para rutas inexistentes", async () => {
		const res = await app.request("/api/v1/no-existe");
		const body = (await res.json()) as ApiErrorResponse;

		assert.equal(res.status, 404);
		assert.equal(body.success, false);
		assert.equal(body.code, "ROUTE_NOT_FOUND");
		assert.equal(body.data, null);
	});
});
