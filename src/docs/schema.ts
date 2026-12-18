import { toJsonSchema } from "@valibot/to-json-schema";
import * as v from "valibot";

import type { AppException } from "../lib/app-exception.js";

type ParameterLocation = "path" | "query" | "header" | "cookie";

/** Convierte un esquema Valibot a JSON Schema Draft 2020-12 compatible con OpenAPI 3.1. */
export const toOpenApiSchema = (
	schema: v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>,
	typeMode: "input" | "output" = "input",
) => {
	const { $schema: _, ...jsonSchema } = toJsonSchema(schema, {
		target: "draft-2020-12",
		errorMode: "ignore",
		typeMode,
	});
	return jsonSchema;
};

/** Convierte un esquema Valibot de objeto en parámetros OpenAPI (path, query, header o cookie). */
export const toOpenApiParameters = (
	schema: v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>,
	location: ParameterLocation,
) => {
	const jsonSchema = toOpenApiSchema(schema, "input");
	const properties = jsonSchema.properties ?? {};
	const requiredFields = new Set(jsonSchema.required ?? []);

	return Object.entries(properties).map(([name, prop]) => {
		if (typeof prop !== "object" || prop === null) {
			return {
				name,
				in: location,
				required: location === "path" || requiredFields.has(name),
				schema: {},
			};
		}

		const { description, ...propSchema } = prop;
		const example = Array.isArray(propSchema.examples)
			? propSchema.examples[0]
			: undefined;

		return {
			name,
			in: location,
			required: location === "path" || requiredFields.has(name),
			...(description ? { description } : {}),
			...(example !== undefined ? { example } : {}),
			schema: propSchema,
		};
	});
};

/** Convierte un esquema de respuesta Valibot en un bloque Response Object de OpenAPI 3.1. */
export const toOpenApiResponse = (
	schema: v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>,
	description?: string,
) => {
	const jsonSchema = toOpenApiSchema(schema, "output");
	const messageProp = jsonSchema.properties?.message;
	const schemaMessage =
		typeof messageProp === "object" && messageProp !== null
			? typeof messageProp.const === "string"
				? messageProp.const
				: Array.isArray(messageProp.examples) &&
						typeof messageProp.examples[0] === "string"
					? messageProp.examples[0]
					: "Respuesta exitosa."
			: "Respuesta exitosa.";

	return {
		description: description ?? schemaMessage,
		content: {
			"application/json": {
				schema: jsonSchema,
			},
		},
	};
};

/** Convierte una AppException (*.errors.ts) en su respuesta OpenAPI 3.1 exacta sin duplicar datos. */
export const toOpenApiError = (exception: AppException) => {
	const schema = v.object({
		success: v.literal(false),
		message: v.pipe(v.string(), v.examples([exception.message])),
		code: v.literal(exception.code),
		statusCode: v.literal(exception.status),
		data: v.null(),
		error: v.object({
			requestId: exception.status >= 500 ? v.string() : v.null(),
			detail: v.null(),
		}),
	});

	return {
		description: exception.message,
		content: {
			"application/json": {
				schema: toOpenApiSchema(schema, "output"),
			},
		},
	};
};

const validationErrorResponseSchema = v.object({
	success: v.literal(false),
	message: v.pipe(
		v.string(),
		v.examples(["Los datos enviados no son válidos."]),
	),
	code: v.literal("VALIDATION_ERROR"),
	statusCode: v.literal(400),
	data: v.null(),
	error: v.object({
		requestId: v.null(),
		detail: v.array(
			v.object({
				field: v.optional(v.pipe(v.string(), v.examples(["campo"]))),
				message: v.pipe(v.string(), v.examples(["Este campo es obligatorio."])),
			}),
		),
	}),
});

/** Esquemas y respuestas globales reutilizables para components de OpenAPI 3.1. */
export const openApiSharedComponents = {
	schemas: {
		ValidationErrorResponse: toOpenApiSchema(
			validationErrorResponseSchema,
			"output",
		),
	},
	responses: {
		ValidationError: {
			description: "Los datos enviados no son válidos.",
			content: {
				"application/json": {
					schema: {
						$ref: "#/components/schemas/ValidationErrorResponse",
					},
				},
			},
		},
	},
};

/** Referencia OpenAPI ($ref) a la respuesta global 400 de validación. */
export const openApiValidationErrorRef = {
	$ref: "#/components/responses/ValidationError",
};
