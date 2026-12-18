import {
	openApiValidationErrorRef,
	toOpenApiError,
	toOpenApiParameters,
	toOpenApiResponse,
	toOpenApiSchema,
} from "../../docs/schema.js";
import { itemErrors } from "./items.errors.js";
import {
	createItemSchema,
	deleteItemSchema,
	getItemSchema,
	listItemsSchema,
	replaceItemSchema,
	updateItemSchema,
} from "./items.schema.js";

const TAGS = ["Ítems"];

export const itemsOpenApiPaths = {
	"/api/v1/items": {
		get: {
			summary: "Listar ítems",
			description: "Obtiene la lista completa de ítems registrados.",
			tags: TAGS,
			responses: {
				"200": toOpenApiResponse(listItemsSchema.response),
			},
		},
		post: {
			summary: "Crear ítem",
			description: "Crea un nuevo ítem validando nombre único.",
			tags: TAGS,
			requestBody: {
				required: true,
				content: {
					"application/json": {
						schema: toOpenApiSchema(createItemSchema.json, "input"),
					},
				},
			},
			responses: {
				"201": toOpenApiResponse(createItemSchema.response),
				"400": openApiValidationErrorRef,
				"409": toOpenApiError(itemErrors.nameAlreadyExists()),
			},
		},
	},
	"/api/v1/items/{id}": {
		get: {
			summary: "Obtener ítem por ID",
			description: "Obtiene los detalles de un ítem por su UUID.",
			tags: TAGS,
			parameters: toOpenApiParameters(getItemSchema.param, "path"),
			responses: {
				"200": toOpenApiResponse(getItemSchema.response),
				"400": openApiValidationErrorRef,
				"404": toOpenApiError(itemErrors.notFound()),
			},
		},
		put: {
			summary: "Reemplazar ítem",
			description: "Reemplaza completamente un ítem existente.",
			tags: TAGS,
			parameters: toOpenApiParameters(replaceItemSchema.param, "path"),
			requestBody: {
				required: true,
				content: {
					"application/json": {
						schema: toOpenApiSchema(replaceItemSchema.json, "input"),
					},
				},
			},
			responses: {
				"200": toOpenApiResponse(replaceItemSchema.response),
				"400": openApiValidationErrorRef,
				"404": toOpenApiError(itemErrors.notFound()),
				"409": toOpenApiError(itemErrors.nameAlreadyExists()),
			},
		},
		patch: {
			summary: "Actualizar ítem",
			description: "Actualiza parcialmente un ítem existente.",
			tags: TAGS,
			parameters: toOpenApiParameters(updateItemSchema.param, "path"),
			requestBody: {
				required: true,
				content: {
					"application/json": {
						schema: toOpenApiSchema(updateItemSchema.json, "input"),
					},
				},
			},
			responses: {
				"200": toOpenApiResponse(updateItemSchema.response),
				"400": openApiValidationErrorRef,
				"404": toOpenApiError(itemErrors.notFound()),
				"409": toOpenApiError(itemErrors.nameAlreadyExists()),
			},
		},
		delete: {
			summary: "Eliminar ítem",
			description: "Elimina un ítem existente por su UUID.",
			tags: TAGS,
			parameters: toOpenApiParameters(deleteItemSchema.param, "path"),
			responses: {
				"200": toOpenApiResponse(deleteItemSchema.response),
				"400": openApiValidationErrorRef,
				"404": toOpenApiError(itemErrors.notFound()),
			},
		},
	},
};
