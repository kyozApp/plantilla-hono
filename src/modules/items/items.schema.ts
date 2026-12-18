import * as v from "valibot";

// ============================================================
// ESQUEMAS BASE
// ============================================================

const itemIdSchema = v.pipe(
	v.string("El ID del ítem no es válido."),
	v.uuid("El ID del ítem debe ser un UUID válido."),
	v.description("Identificador único UUID del ítem."),
	v.examples(["019557a2-7b81-7f83-99b8-17a412b3c4d5"]),
);

const itemSchema = v.object({
	id: itemIdSchema,
	name: v.pipe(
		v.string(),
		v.description("Nombre del ítem."),
		v.examples(["Teclado mecánico"]),
	),
	description: v.optional(
		v.pipe(
			v.string(),
			v.description("Descripción del ítem."),
			v.examples(["Teclado mecánico compacto con switches táctiles."]),
		),
	),
	createdAt: v.pipe(
		v.string(),
		v.isoTimestamp(),
		v.description("Fecha de creación en formato ISO 8601 UTC."),
		v.examples(["2026-12-17T15:00:00.000Z"]),
	),
	updatedAt: v.pipe(
		v.string(),
		v.isoTimestamp(),
		v.description("Fecha de última actualización en formato ISO 8601 UTC."),
		v.examples(["2026-12-17T15:00:00.000Z"]),
	),
});

// ============================================================
// LECTURA
// ============================================================

export const listItemsSchema = {
	response: v.object({
		success: v.literal(true),
		message: v.string(),
		code: v.string(),
		statusCode: v.literal(200),
		data: v.array(itemSchema),
		error: v.null(),
	}),
};

export const getItemSchema = {
	param: v.object({ id: itemIdSchema }),
	response: v.object({
		success: v.literal(true),
		message: v.string(),
		code: v.string(),
		statusCode: v.literal(200),
		data: itemSchema,
		error: v.null(),
	}),
};

// ============================================================
// ESCRITURA
// ============================================================

export const createItemSchema = {
	json: v.object({
		name: v.pipe(
			v.string("El nombre debe ser un texto válido."),
			v.trim(),
			v.nonEmpty("El nombre es obligatorio."),
			v.minLength(3, "El nombre debe tener al menos 3 caracteres."),
			v.maxLength(100, "El nombre no puede superar los 100 caracteres."),
			v.description("Nombre único del ítem."),
			v.examples(["Teclado mecánico"]),
		),
		description: v.optional(
			v.pipe(
				v.string("La descripción debe ser un texto válido."),
				v.trim(),
				v.maxLength(500, "La descripción no puede superar los 500 caracteres."),
				v.description("Descripción opcional del ítem."),
				v.examples(["Teclado mecánico compacto con switches táctiles."]),
			),
		),
	}),
	response: v.object({
		success: v.literal(true),
		message: v.string(),
		code: v.string(),
		statusCode: v.literal(201),
		data: v.omit(itemSchema, ["updatedAt"]),
		error: v.null(),
	}),
};

export const replaceItemSchema = {
	param: v.object({ id: itemIdSchema }),
	json: createItemSchema.json,
	response: v.object({
		success: v.literal(true),
		message: v.string(),
		code: v.string(),
		statusCode: v.literal(200),
		data: v.omit(itemSchema, ["createdAt"]),
		error: v.null(),
	}),
};

export const updateItemSchema = {
	param: v.object({ id: itemIdSchema }),
	json: v.pipe(
		v.partial(createItemSchema.json),
		v.minEntries(1, "Debe enviar al menos un campo para actualizar."),
	),
	response: v.object({
		success: v.literal(true),
		message: v.string(),
		code: v.string(),
		statusCode: v.literal(200),
		data: v.omit(itemSchema, ["createdAt"]),
		error: v.null(),
	}),
};

export const deleteItemSchema = {
	param: v.object({ id: itemIdSchema }),
	response: v.object({
		success: v.literal(true),
		message: v.string(),
		code: v.string(),
		statusCode: v.literal(200),
		data: v.null(),
		error: v.null(),
	}),
};

export type Item = v.InferOutput<typeof itemSchema>;
export type CreateItemInput = v.InferOutput<typeof createItemSchema.json>;
export type ReplaceItemInput = v.InferOutput<typeof replaceItemSchema.json>;
export type UpdateItemInput = v.InferOutput<typeof updateItemSchema.json>;
