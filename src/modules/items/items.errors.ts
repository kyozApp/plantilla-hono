import { AppException } from "../../lib/app-exception.js";

export const itemErrors = {
	notFound: () =>
		new AppException(404, {
			code: "ITEM_NOT_FOUND",
			message: "El ítem no fue encontrado.",
		}),

	nameAlreadyExists: () =>
		new AppException(409, {
			code: "ITEM_ALREADY_EXISTS",
			message: "Ya existe un ítem con ese nombre.",
		}),
};
