import { timeout } from "hono/timeout";

import { AppException } from "../lib/app-exception.js";

/** Aplica un tiempo máximo de respuesta (en ms) devolviendo 408 con formato uniforme. */
export const requestTimeout = (ms: number = 10_000) =>
	timeout(
		ms,
		() =>
			new AppException(408, {
				code: "REQUEST_TIMEOUT",
				message: "La solicitud excedió el tiempo máximo de espera.",
			}),
	);
