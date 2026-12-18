import type { NotFoundHandler } from "hono";

/** Maneja rutas no encontradas (404) sin loguear en consola. */
export const notFoundHandler: NotFoundHandler = (c) => {
	return c.json(
		{
			success: false,
			message: `La ruta ${c.req.method} ${c.req.path} no existe.`,
			code: "ROUTE_NOT_FOUND",
			statusCode: 404,
			data: null,
			error: {
				requestId: null,
				detail: null,
			},
		},
		404,
	);
};
