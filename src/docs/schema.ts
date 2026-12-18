import { toJsonSchema } from "@valibot/to-json-schema";
import * as v from "valibot";

type ParameterLocation = "path" | "query" | "header" | "cookie";

/** Convierte un esquema Valibot a JSON Schema compatible con OpenAPI 3.1. */
export const toOpenApiSchema = (
	schema: v.BaseSchema<unknown, unknown, v.BaseIssue<unknown>>,
	typeMode: "input" | "output" = "input",
) => {
	const { $schema: _, ...jsonSchema } = toJsonSchema(schema, {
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

const errorResponseSchema = v.object({
	success: v.literal(false),
	message: v.string(),
	code: v.string(),
	statusCode: v.number(),
	data: v.null(),
	error: v.object({
		requestId: v.nullable(v.string()),
		detail: v.nullable(
			v.array(
				v.object({
					field: v.optional(v.string()),
					message: v.string(),
				}),
			),
		),
	}),
});

export const openApiErrorContent = {
	"application/json": {
		schema: toOpenApiSchema(errorResponseSchema, "output"),
	},
};
