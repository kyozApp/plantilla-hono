import assert from "node:assert/strict";
import { describe, it } from "node:test";

import app from "../../app.js";

type ApiResponse<T = unknown> = {
	success: boolean;
	message: string;
	code: string;
	statusCode: number;
	data: T;
	error: {
		requestId: string | null;
		detail: Array<{ field?: string; message: string }> | null;
	} | null;
};

describe("Módulo items (/api/v1/items)", () => {
	it("expone sus rutas en el documento OpenAPI 3.1", async () => {
		const res = await app.request("/docs/openapi.json");
		const spec = (await res.json()) as {
			paths: Record<string, unknown>;
		};

		assert.equal(res.status, 200);
		assert.ok("/api/v1/items" in spec.paths);
		assert.ok("/api/v1/items/{id}" in spec.paths);
	});

	it("ejecuta ciclo completo crear → leer → reemplazar → actualizar → limpiar descripción → eliminar", async () => {
		// Listar inicial
		const listRes = await app.request("/api/v1/items");
		const listBody = (await listRes.json()) as ApiResponse<
			Array<{ id: string }>
		>;

		assert.equal(listRes.status, 200);
		assert.equal(listBody.code, "ITEMS_LISTED");
		assert.ok(listBody.data.length >= 1);

		// Crear (201)
		const createRes = await app.request("/api/v1/items", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				name: "  Monitor 4K  ",
				description: "Panel IPS de 27 pulgadas.",
			}),
		});
		const createBody = (await createRes.json()) as ApiResponse<{
			id: string;
			name: string;
			description?: string;
			createdAt: string;
		}>;

		assert.equal(createRes.status, 201);
		assert.equal(createBody.code, "ITEM_CREATED");
		assert.equal(createBody.data.name, "Monitor 4K");
		assert.equal(createBody.data.description, "Panel IPS de 27 pulgadas.");

		const itemId = createBody.data.id;

		// Nombre duplicado case-insensitive (409)
		const dupRes = await app.request("/api/v1/items", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "monitor 4k" }),
		});
		const dupBody = (await dupRes.json()) as ApiResponse<null>;

		assert.equal(dupRes.status, 409);
		assert.equal(dupBody.code, "ITEM_ALREADY_EXISTS");

		// Obtener por ID (200)
		const getRes = await app.request(`/api/v1/items/${itemId}`);
		const getBody = (await getRes.json()) as ApiResponse<{
			id: string;
			name: string;
		}>;

		assert.equal(getRes.status, 200);
		assert.equal(getBody.code, "ITEM_FOUND");
		assert.equal(getBody.data.id, itemId);

		// Reemplazar con PUT (200)
		const putRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "PUT",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				name: "Monitor OLED 4K",
				description: "Actualizado vía PUT.",
			}),
		});
		const putBody = (await putRes.json()) as ApiResponse<{
			name: string;
			description?: string;
		}>;

		assert.equal(putRes.status, 200);
		assert.equal(putBody.code, "ITEM_REPLACED");
		assert.equal(putBody.data.name, "Monitor OLED 4K");
		assert.equal(putBody.data.description, "Actualizado vía PUT.");

		// Actualizar nombre con PATCH (200)
		const patchNameRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "PATCH",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "Monitor OLED Pro" }),
		});
		const patchNameBody = (await patchNameRes.json()) as ApiResponse<{
			name: string;
			description?: string;
		}>;

		assert.equal(patchNameRes.status, 200);
		assert.equal(patchNameBody.code, "ITEM_UPDATED");
		assert.equal(patchNameBody.data.name, "Monitor OLED Pro");
		assert.equal(patchNameBody.data.description, "Actualizado vía PUT.");

		// Conflicto de nombre duplicado en PUT y PATCH (409)
		const dupPutRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "PUT",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "ítem de ejemplo" }),
		});
		const dupPutBody = (await dupPutRes.json()) as ApiResponse<null>;
		assert.equal(dupPutRes.status, 409);
		assert.equal(dupPutBody.code, "ITEM_ALREADY_EXISTS");

		const dupPatchRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "PATCH",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "ítem de ejemplo" }),
		});
		const dupPatchBody = (await dupPatchRes.json()) as ApiResponse<null>;
		assert.equal(dupPatchRes.status, 409);
		assert.equal(dupPatchBody.code, "ITEM_ALREADY_EXISTS");

		// Limpiar description con PATCH null (200)
		const patchRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "PATCH",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ description: null }),
		});
		const patchBody = (await patchRes.json()) as ApiResponse<{
			name: string;
			description?: string;
		}>;

		assert.equal(patchRes.status, 200);
		assert.equal(patchBody.code, "ITEM_UPDATED");
		assert.equal(patchBody.data.name, "Monitor OLED Pro");
		assert.equal("description" in patchBody.data, false);

		// Eliminar (200)
		const delRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "DELETE",
		});
		const delBody = (await delRes.json()) as ApiResponse<null>;

		assert.equal(delRes.status, 200);
		assert.equal(delBody.code, "ITEM_DELETED");
		assert.equal(delBody.data, null);

		// Confirmar 404 tras eliminar en GET, PUT, PATCH y DELETE
		const missingGetRes = await app.request(`/api/v1/items/${itemId}`);
		const missingGetBody = (await missingGetRes.json()) as ApiResponse<null>;
		assert.equal(missingGetRes.status, 404);
		assert.equal(missingGetBody.code, "ITEM_NOT_FOUND");

		const missingPutRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "PUT",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "No existe" }),
		});
		const missingPutBody = (await missingPutRes.json()) as ApiResponse<null>;
		assert.equal(missingPutRes.status, 404);
		assert.equal(missingPutBody.code, "ITEM_NOT_FOUND");

		const missingPatchRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "PATCH",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "No existe" }),
		});
		const missingPatchBody =
			(await missingPatchRes.json()) as ApiResponse<null>;
		assert.equal(missingPatchRes.status, 404);
		assert.equal(missingPatchBody.code, "ITEM_NOT_FOUND");

		const missingDelRes = await app.request(`/api/v1/items/${itemId}`, {
			method: "DELETE",
		});
		const missingDelBody = (await missingDelRes.json()) as ApiResponse<null>;
		assert.equal(missingDelRes.status, 404);
		assert.equal(missingDelBody.code, "ITEM_NOT_FOUND");
	});

	it("rechaza payloads inválidos con formato de error uniforme", async () => {
		// UUID inválido
		const badIdRes = await app.request("/api/v1/items/no-es-uuid");
		const badIdBody = (await badIdRes.json()) as ApiResponse<null>;
		assert.equal(badIdRes.status, 400);
		assert.equal(badIdBody.code, "VALIDATION_ERROR");
		assert.equal(badIdBody.error?.detail?.[0]?.field, "id");

		// JSON malformado
		const badJsonRes = await app.request("/api/v1/items", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: "{malformed",
		});
		const badJsonBody = (await badJsonRes.json()) as ApiResponse<null>;
		assert.equal(badJsonRes.status, 400);
		assert.equal(badJsonBody.code, "INVALID_JSON");

		// Content-Type inválido con coma
		const badCtRes = await app.request("/api/v1/items", {
			method: "POST",
			headers: { "content-type": "application/json, text/plain" },
			body: JSON.stringify({ name: "Teclado" }),
		});
		const badCtBody = (await badCtRes.json()) as ApiResponse<null>;
		assert.equal(badCtRes.status, 400);
		assert.equal(badCtBody.code, "INVALID_CONTENT_TYPE");

		// Descripción vacía tras trim
		const emptyDescRes = await app.request("/api/v1/items", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ name: "Teclado", description: "   " }),
		});
		const emptyDescBody = (await emptyDescRes.json()) as ApiResponse<null>;
		assert.equal(emptyDescRes.status, 400);
		assert.equal(emptyDescBody.code, "VALIDATION_ERROR");
		assert.equal(emptyDescBody.error?.detail?.[0]?.field, "description");

		// PATCH sin campos válidos
		const emptyPatchRes = await app.request(
			"/api/v1/items/019557a2-7b81-7f83-99b8-17a412b3c4d5",
			{
				method: "PATCH",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ campoDesconocido: true }),
			},
		);
		const emptyPatchBody = (await emptyPatchRes.json()) as ApiResponse<null>;
		assert.equal(emptyPatchRes.status, 400);
		assert.equal(emptyPatchBody.code, "VALIDATION_ERROR");
	});
});
