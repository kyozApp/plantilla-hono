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

const itemNameSchema = v.pipe(
	v.string("El nombre debe ser un texto válido."),
	v.trim(),
	v.nonEmpty("El nombre es obligatorio."),
	v.minLength(3, "El nombre debe tener al menos 3 caracteres."),
	v.maxLength(100, "El nombre no puede superar los 100 caracteres."),
	v.description("Nombre único del ítem."),
	v.examples(["Teclado mecánico"]),
);

const itemDescriptionSchema = v.pipe(
	v.string("La descripción debe ser un texto válido."),
	v.trim(),
	v.nonEmpty("La descripción no puede estar vacía."),
	v.maxLength(500, "La descripción no puede superar los 500 caracteres."),
	v.description("Descripción opcional del ítem."),
	v.examples(["Teclado mecánico compacto con switches táctiles."]),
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
		message: v.pipe(v.string(), v.examples(["Lista de ítems."])),
		code: v.literal("ITEMS_LISTED"),
		statusCode: v.literal(200),
		data: v.array(itemSchema),
		error: v.null(),
	}),
};

export const getItemSchema = {
	param: v.object({ id: itemIdSchema }),
	response: v.object({
		success: v.literal(true),
		message: v.pipe(v.string(), v.examples(["Detalles del ítem."])),
		code: v.literal("ITEM_FOUND"),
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
		name: itemNameSchema,
		description: v.optional(itemDescriptionSchema),
	}),
	response: v.object({
		success: v.literal(true),
		message: v.pipe(v.string(), v.examples(["Ítem creado exitosamente."])),
		code: v.literal("ITEM_CREATED"),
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
		message: v.pipe(v.string(), v.examples(["Ítem reemplazado exitosamente."])),
		code: v.literal("ITEM_REPLACED"),
		statusCode: v.literal(200),
		data: v.omit(itemSchema, ["createdAt"]),
		error: v.null(),
	}),
};

export const updateItemSchema = {
	param: v.object({ id: itemIdSchema }),
	json: v.pipe(
		v.object({
			name: v.optional(itemNameSchema),
			description: v.nullish(itemDescriptionSchema),
		}),
		v.minEntries(1, "Debe enviar al menos un campo para actualizar."),
	),
	response: v.object({
		success: v.literal(true),
		message: v.pipe(v.string(), v.examples(["Ítem actualizado exitosamente."])),
		code: v.literal("ITEM_UPDATED"),
		statusCode: v.literal(200),
		data: v.omit(itemSchema, ["createdAt"]),
		error: v.null(),
	}),
};

export const deleteItemSchema = {
	param: v.object({ id: itemIdSchema }),
	response: v.object({
		success: v.literal(true),
		message: v.pipe(v.string(), v.examples(["Ítem eliminado exitosamente."])),
		code: v.literal("ITEM_DELETED"),
		statusCode: v.literal(200),
		data: v.null(),
		error: v.null(),
	}),
};

// ============================================================
// TIPOS INFERIDOS
// ============================================================

export type Item = v.InferOutput<typeof itemSchema>;

export type ListItemsOutput = v.InferOutput<
	typeof listItemsSchema.response
>["data"];
export type GetItemOutput = v.InferOutput<
	typeof getItemSchema.response
>["data"];

export type CreateItemInput = v.InferOutput<typeof createItemSchema.json>;
export type CreateItemOutput = v.InferOutput<
	typeof createItemSchema.response
>["data"];

export type ReplaceItemInput = v.InferOutput<typeof replaceItemSchema.json>;
export type ReplaceItemOutput = v.InferOutput<
	typeof replaceItemSchema.response
>["data"];

export type UpdateItemInput = v.InferOutput<typeof updateItemSchema.json>;
export type UpdateItemOutput = v.InferOutput<
	typeof updateItemSchema.response
>["data"];

export type DeleteItemOutput = v.InferOutput<
	typeof deleteItemSchema.response
>["data"];
