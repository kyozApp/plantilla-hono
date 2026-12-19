import { itemErrors } from "./items.errors.js";
import type {
	CreateItemInput,
	CreateItemOutput,
	DeleteItemOutput,
	GetItemOutput,
	Item,
	ListItemsOutput,
	ReplaceItemInput,
	ReplaceItemOutput,
	UpdateItemInput,
	UpdateItemOutput,
} from "./items.schema.js";

const now = new Date().toISOString();
const seedId = crypto.randomUUID();

const store = new Map<string, Item>([
	[
		seedId,
		{
			id: seedId,
			name: "Ítem de ejemplo",
			description: "Recurso de ejemplo para probar los endpoints CRUD.",
			createdAt: now,
			updatedAt: now,
		},
	],
]);

const hasDuplicateName = (name: string, excludeId?: string): boolean => {
	const normalized = name.toLowerCase();

	for (const item of store.values()) {
		if (item.id !== excludeId && item.name.toLowerCase() === normalized) {
			return true;
		}
	}

	return false;
};

// ============================================================
// LECTURA
// ============================================================

/** Devuelve todos los ítems registrados. */
export const listItems = (): ListItemsOutput => Array.from(store.values());

/** Busca un ítem por ID o lanza 404 si no existe. */
export const getItemById = (id: string): GetItemOutput => {
	const item = store.get(id);

	if (!item) {
		throw itemErrors.notFound();
	}

	return item;
};

// ============================================================
// ESCRITURA
// ============================================================

/** Crea un nuevo ítem verificando que su nombre sea único. */
export const createItem = (input: CreateItemInput): CreateItemOutput => {
	if (hasDuplicateName(input.name)) {
		throw itemErrors.nameAlreadyExists();
	}

	const timestamp = new Date().toISOString();
	const item: Item = {
		id: crypto.randomUUID(),
		name: input.name,
		...(input.description !== undefined
			? { description: input.description }
			: {}),
		createdAt: timestamp,
		updatedAt: timestamp,
	};

	store.set(item.id, item);

	const { updatedAt: _, ...created } = item;
	return created;
};

/** Reemplaza completamente un ítem existente validando unicidad de nombre. */
export const replaceItem = (
	id: string,
	input: ReplaceItemInput,
): ReplaceItemOutput => {
	const existing = getItemById(id);

	if (hasDuplicateName(input.name, id)) {
		throw itemErrors.nameAlreadyExists();
	}

	const replaced: Item = {
		id: existing.id,
		name: input.name,
		...(input.description !== undefined
			? { description: input.description }
			: {}),
		createdAt: existing.createdAt,
		updatedAt: new Date().toISOString(),
	};

	store.set(id, replaced);

	const { createdAt: _, ...result } = replaced;
	return result;
};

/** Actualiza parcialmente un ítem existente validando unicidad de nombre. */
export const updateItem = (
	id: string,
	input: UpdateItemInput,
): UpdateItemOutput => {
	const existing = getItemById(id);

	if (input.name !== undefined && hasDuplicateName(input.name, id)) {
		throw itemErrors.nameAlreadyExists();
	}

	const { description: _existingDesc, ...existingWithoutDesc } = existing;
	const nextDescription =
		input.description === null
			? undefined
			: (input.description ?? existing.description);

	const updated: Item = {
		...existingWithoutDesc,
		...(input.name !== undefined ? { name: input.name } : {}),
		...(nextDescription !== undefined ? { description: nextDescription } : {}),
		updatedAt: new Date().toISOString(),
	};

	store.set(id, updated);

	const { createdAt: _, ...result } = updated;
	return result;
};

/** Elimina un ítem por ID o lanza 404 si no existe. */
export const deleteItem = (id: string): DeleteItemOutput => {
	if (!store.delete(id)) {
		throw itemErrors.notFound();
	}

	return null;
};
