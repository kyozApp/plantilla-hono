import { Hono } from "hono";
import { defineHandler } from "hono/handler";

import { requestTimeout } from "../../middlewares/timeout.js";
import {
	createItemSchema,
	deleteItemSchema,
	getItemSchema,
	listItemsSchema,
	replaceItemSchema,
	updateItemSchema,
} from "./items.schema.js";
import {
	createItem,
	deleteItem,
	getItemById,
	listItems,
	replaceItem,
	updateItem,
} from "./items.service.js";

export const itemsRouter = new Hono()
	// ============================================================
	// LECTURA
	// ============================================================
	.get(
		"/",
		defineHandler(listItemsSchema)(() => {
			const items = listItems();
			return {
				success: true,
				message: "Lista de ítems.",
				code: "ITEMS_LISTED",
				statusCode: 200,
				data: items,
				error: null,
			};
		}),
	)
	.get(
		"/:id",
		defineHandler(getItemSchema)((_c, { param }) => {
			const item = getItemById(param.id);
			return {
				success: true,
				message: "Detalles del ítem.",
				code: "ITEM_FOUND",
				statusCode: 200,
				data: item,
				error: null,
			};
		}),
	)

	// ============================================================
	// ESCRITURA
	// ============================================================
	.post(
		"/",
		defineHandler(createItemSchema)(requestTimeout(5_000), (c, { json }) => {
			const item = createItem(json);
			c.status(201);
			return {
				success: true,
				message: "Ítem creado exitosamente.",
				code: "ITEM_CREATED",
				statusCode: 201,
				data: item,
				error: null,
			};
		}),
	)
	.put(
		"/:id",
		defineHandler(replaceItemSchema)((_c, { param, json }) => {
			const item = replaceItem(param.id, json);
			return {
				success: true,
				message: "Ítem reemplazado exitosamente.",
				code: "ITEM_REPLACED",
				statusCode: 200,
				data: item,
				error: null,
			};
		}),
	)
	.patch(
		"/:id",
		defineHandler(updateItemSchema)((_c, { param, json }) => {
			const item = updateItem(param.id, json);
			return {
				success: true,
				message: "Ítem actualizado exitosamente.",
				code: "ITEM_UPDATED",
				statusCode: 200,
				data: item,
				error: null,
			};
		}),
	)
	.delete(
		"/:id",
		defineHandler(deleteItemSchema)((_c, { param }) => {
			const data = deleteItem(param.id);
			return {
				success: true,
				message: "Ítem eliminado exitosamente.",
				code: "ITEM_DELETED",
				statusCode: 200,
				data,
				error: null,
			};
		}),
	);
