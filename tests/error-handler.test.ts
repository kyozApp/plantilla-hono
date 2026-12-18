import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { Hono } from "hono";
import { defineHandler } from "hono/handler";
import { HTTPException } from "hono/http-exception";
import { requestId } from "hono/request-id";
import * as v from "valibot";

import { AppException } from "../src/lib/app-exception.js";
import { errorHandler } from "../src/middlewares/error-handler.js";
import { requestTimeout } from "../src/middlewares/timeout.js";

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

	testApp.get("/http-form-data", () => {
		throw new HTTPException(400, {
			message: "Malformed FormData request. Invalid boundary",
		});
	});

	testApp.get("/http-custom-issues", () => {
		throw new HTTPException(400, {
			message: "Error personalizado.",
			cause: { issues: ["no-es-grupo-de-defineHandler"] },
		});
	});

	testApp.get("/timeout", requestTimeout(20), async (c) => {
		await delay(60);
		return c.json({ ok: true });
	});

	testApp.get(
		"/bad-response",
		defineHandler({
			response: v.object({ count: v.number() }),
		})(() => ({ count: "invalido" }) as unknown as { count: number }),
	);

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

	it("devuelve 408 uniforme cuando excede requestTimeout", async () => {
		const testApp = createTestApp();
		const res = await testApp.request("/timeout");
		const body = await res.json();

		assert.equal(res.status, 408);
		assert.deepEqual(body, {
			success: false,
			message: "La solicitud excedió el tiempo máximo de espera.",
			code: "REQUEST_TIMEOUT",
			statusCode: 408,
			data: null,
			error: {
				requestId: null,
				detail: null,
			},
		});
	});

	it("devuelve 400 INVALID_FORM_DATA y tolera causes con issues no estándar", async () => {
		const testApp = createTestApp();

		const formRes = await testApp.request("/http-form-data");
		const formBody = await formRes.json();

		assert.equal(formRes.status, 400);
		assert.deepEqual(formBody, {
			success: false,
			message: "El formulario enviado no es válido.",
			code: "INVALID_FORM_DATA",
			statusCode: 400,
			data: null,
			error: {
				requestId: null,
				detail: null,
			},
		});

		const customRes = await testApp.request("/http-custom-issues");
		const customBody = await customRes.json();

		assert.equal(customRes.status, 400);
		assert.deepEqual(customBody, {
			success: false,
			message: "Error personalizado.",
			code: "BAD_REQUEST",
			statusCode: 400,
			data: null,
			error: {
				requestId: null,
				detail: null,
			},
		});
	});

	it("devuelve 500 con requestId cuando falla la validación de response en defineHandler", async () => {
		const testApp = createTestApp();
		const originalError = console.error;
		console.error = () => {};

		try {
			const res = await testApp.request("/bad-response");
			const body = (await res.json()) as {
				success: boolean;
				message: string;
				code: string;
				statusCode: number;
				data: null;
				error: { requestId: string | null; detail: null };
			};

			assert.equal(res.status, 500);
			assert.equal(body.success, false);
			assert.equal(body.code, "INTERNAL_SERVER_ERROR");
			assert.equal(body.message, "Ocurrió un error interno en el servidor.");
			assert.equal(body.statusCode, 500);
			assert.equal(body.data, null);
			assert.equal(typeof body.error.requestId, "string");
			assert.equal(body.error.detail, null);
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
