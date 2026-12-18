import {
	openApiErrorContent,
	toOpenApiParameters,
	toOpenApiSchema,
} from "../../docs/schema.js";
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
				"200": {
					description: "Lista de ítems obtenida exitosamente.",
					content: {
						"application/json": {
							schema: toOpenApiSchema(listItemsSchema.response, "output"),
						},
					},
				},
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
				"201": {
					description: "Ítem creado exitosamente.",
					content: {
						"application/json": {
							schema: toOpenApiSchema(createItemSchema.response, "output"),
						},
					},
				},
				"400": {
					description: "Datos de entrada inválidos.",
					content: openApiErrorContent,
				},
				"409": {
					description: "Ya existe un ítem con ese nombre.",
					content: openApiErrorContent,
				},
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
				"200": {
					description: "Ítem encontrado.",
					content: {
						"application/json": {
							schema: toOpenApiSchema(getItemSchema.response, "output"),
						},
					},
				},
				"400": {
					description: "ID de ítem inválido.",
					content: openApiErrorContent,
				},
				"404": {
					description: "Ítem no encontrado.",
					content: openApiErrorContent,
				},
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
				"200": {
					description: "Ítem reemplazado exitosamente.",
					content: {
						"application/json": {
							schema: toOpenApiSchema(replaceItemSchema.response, "output"),
						},
					},
				},
				"400": {
					description: "Datos de entrada inválidos.",
					content: openApiErrorContent,
				},
				"404": {
					description: "Ítem no encontrado.",
					content: openApiErrorContent,
				},
				"409": {
					description: "Ya existe un ítem con ese nombre.",
					content: openApiErrorContent,
				},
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
				"200": {
					description: "Ítem actualizado exitosamente.",
					content: {
						"application/json": {
							schema: toOpenApiSchema(updateItemSchema.response, "output"),
						},
					},
				},
				"400": {
					description: "Datos de entrada inválidos.",
					content: openApiErrorContent,
				},
				"404": {
					description: "Ítem no encontrado.",
					content: openApiErrorContent,
				},
				"409": {
					description: "Ya existe un ítem con ese nombre.",
					content: openApiErrorContent,
				},
			},
		},
		delete: {
			summary: "Eliminar ítem",
			description: "Elimina un ítem existente por su UUID.",
			tags: TAGS,
			parameters: toOpenApiParameters(deleteItemSchema.param, "path"),
			responses: {
				"200": {
					description: "Ítem eliminado exitosamente.",
					content: {
						"application/json": {
							schema: toOpenApiSchema(deleteItemSchema.response, "output"),
						},
					},
				},
				"400": {
					description: "ID de ítem inválido.",
					content: openApiErrorContent,
				},
				"404": {
					description: "Ítem no encontrado.",
					content: openApiErrorContent,
				},
			},
		},
	},
};
