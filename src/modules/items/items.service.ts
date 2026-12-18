import { itemErrors } from "./items.errors.js";
import type {
	CreateItemInput,
	Item,
	ReplaceItemInput,
	UpdateItemInput,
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
export const listItems = (): Item[] => Array.from(store.values());

/** Busca un ítem por ID o lanza 404 si no existe. */
export const getItemById = (id: string): Item => {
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
export const createItem = (input: CreateItemInput): Item => {
	if (hasDuplicateName(input.name)) {
		throw itemErrors.nameAlreadyExists();
	}

	const timestamp = new Date().toISOString();
	const item: Item = {
		id: crypto.randomUUID(),
		name: input.name,
		description: input.description,
		createdAt: timestamp,
		updatedAt: timestamp,
	};

	store.set(item.id, item);
	return item;
};

/** Reemplaza completamente un ítem existente validando unicidad de nombre. */
export const replaceItem = (id: string, input: ReplaceItemInput): Item => {
	const existing = getItemById(id);

	if (hasDuplicateName(input.name, id)) {
		throw itemErrors.nameAlreadyExists();
	}

	const replaced: Item = {
		id: existing.id,
		name: input.name,
		description: input.description,
		createdAt: existing.createdAt,
		updatedAt: new Date().toISOString(),
	};

	store.set(id, replaced);
	return replaced;
};

/** Actualiza parcialmente un ítem existente validando unicidad de nombre. */
export const updateItem = (id: string, input: UpdateItemInput): Item => {
	const existing = getItemById(id);

	if (input.name && hasDuplicateName(input.name, id)) {
		throw itemErrors.nameAlreadyExists();
	}

	const updated: Item = {
		...existing,
		...input,
		updatedAt: new Date().toISOString(),
	};

	store.set(id, updated);
	return updated;
};

/** Elimina un ítem por ID o lanza 404 si no existe. */
export const deleteItem = (id: string): void => {
	if (!store.delete(id)) {
		throw itemErrors.notFound();
	}
};
