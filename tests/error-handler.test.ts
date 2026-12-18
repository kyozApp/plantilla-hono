import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { requestId } from "hono/request-id";

import { AppException } from "../src/lib/app-exception.js";
import { errorHandler } from "../src/middlewares/error-handler.js";

const createTestApp = () => {
	const testApp = new Hono();
	testApp.use(requestId());
	testApp.onError(errorHandler);

	testApp.get("/app-4xx", () => {
		throw new AppException(409, {
			code: "RESOURCE_CONFLICT",
			message: "Conflicto de negocio.",
		});
	});

	testApp.get("/app-5xx", () => {
		throw new AppException(502, {
			code: "UPSTREAM_UNAVAILABLE",
			message: "Servicio externo no disponible.",
		});
	});

	testApp.get("/http-401", () => {
		throw new HTTPException(401, {
			message: "Token expirado.",
			res: new Response("Unauthorized", {
				status: 401,
				headers: {
					"WWW-Authenticate": 'Bearer error="invalid_token"',
				},
			}),
		});
	});

	testApp.get("/http-413", () => {
		throw new HTTPException(413);
	});

	testApp.get("/http-503", () => {
		throw new HTTPException(503, {
			res: new Response("Service Unavailable", {
				status: 503,
				headers: { "Retry-After": "30" },
			}),
		});
	});

	testApp.get("/unhandled", () => {
		throw new Error("Fallo inesperado");
	});

	return testApp;
};

describe("errorHandler", () => {
	it("devuelve AppException 4xx sin requestId", async () => {
		const testApp = createTestApp();
		const res = await testApp.request("/app-4xx");
		const body = await res.json();

		assert.equal(res.status, 409);
		assert.deepEqual(body, {
			success: false,
			message: "Conflicto de negocio.",
			code: "RESOURCE_CONFLICT",
			statusCode: 409,
			data: null,
			error: {
				requestId: null,
				detail: null,
			},
		});
	});

	it("devuelve AppException 5xx incluyendo requestId", async () => {
		const testApp = createTestApp();
		const originalError = console.error;
		console.error = () => {};

		try {
			const res = await testApp.request("/app-5xx");
			const body = (await res.json()) as {
				statusCode: number;
				code: string;
				error: { requestId: string | null; detail: null };
			};

			assert.equal(res.status, 502);
			assert.equal(body.code, "UPSTREAM_UNAVAILABLE");
			assert.equal(body.statusCode, 502);
			assert.equal(typeof body.error.requestId, "string");
			assert.ok(body.error.requestId && body.error.requestId.length > 0);
		} finally {
			console.error = originalError;
		}
	});

	it("preserva el estado, código y cabeceras HTTP en HTTPException genéricos de Hono (401, 413, 503)", async () => {
		const testApp = createTestApp();

		const res401 = await testApp.request("/http-401");
		const body401 = await res401.json();

		assert.equal(res401.status, 401);
		assert.equal(
			res401.headers.get("www-authenticate"),
			'Bearer error="invalid_token"',
		);
		assert.deepEqual(body401, {
			success: false,
			message: "Token expirado.",
			code: "UNAUTHORIZED",
			statusCode: 401,
			data: null,
			error: {
				requestId: null,
				detail: null,
			},
		});

		const res413 = await testApp.request("/http-413");
		const body413 = await res413.json();

		assert.equal(res413.status, 413);
		assert.deepEqual(body413, {
			success: false,
			message: "El cuerpo de la solicitud supera el tamaño permitido.",
			code: "PAYLOAD_TOO_LARGE",
			statusCode: 413,
			data: null,
			error: {
				requestId: null,
				detail: null,
			},
		});

		const originalError = console.error;
		console.error = () => {};
		try {
			const res503 = await testApp.request("/http-503");
			const body503 = (await res503.json()) as {
				code: string;
				statusCode: number;
				error: { requestId: string | null };
			};

			assert.equal(res503.status, 503);
			assert.equal(res503.headers.get("retry-after"), "30");
			assert.equal(body503.code, "SERVICE_UNAVAILABLE");
			assert.equal(typeof body503.error.requestId, "string");
		} finally {
			console.error = originalError;
		}
	});

	it("devuelve 500 con requestId para errores inesperados", async () => {
		const testApp = createTestApp();
		const originalError = console.error;
		console.error = () => {};

		try {
			const res = await testApp.request("/unhandled");
			const body = (await res.json()) as {
				success: boolean;
				code: string;
				statusCode: number;
				error: { requestId: string | null; detail: null };
			};

			assert.equal(res.status, 500);
			assert.equal(body.success, false);
			assert.equal(body.code, "INTERNAL_SERVER_ERROR");
			assert.equal(body.statusCode, 500);
			assert.equal(typeof body.error.requestId, "string");
		} finally {
			console.error = originalError;
		}
	});
});
