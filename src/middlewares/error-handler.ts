import type { Context, ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";

import { type Env, env } from "../env.js";
import { AppException } from "../lib/app-exception.js";
import { logger as defaultLogger, type Logger } from "../lib/logger.js";

type ValidationFieldIssue = {
	field?: string;
	message: string;
};

type StandardIssue = {
	message: string;
	path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
};

type ValidationCause = {
	issues: ReadonlyArray<{
		slot: string;
		issues: ReadonlyArray<StandardIssue>;
	}>;
};

type ErrorResponseOptions = {
	code: string;
	message: string;
	requestId?: string | null;
	detail?: ValidationFieldIssue[] | null;
	headers?: Record<string, string>;
};

const PRESERVED_HTTP_HEADERS = [
	"www-authenticate",
	"retry-after",
	"allow",
] as const;

const HTTP_EXCEPTION_DEFAULTS: Record<
	number,
	{ code: string; message: string }
> = {
	400: { code: "BAD_REQUEST", message: "La solicitud no es válida." },
	401: { code: "UNAUTHORIZED", message: "No autorizado." },
	403: {
		code: "FORBIDDEN",
		message: "No tiene permisos para acceder a este recurso.",
	},
	404: { code: "NOT_FOUND", message: "El recurso solicitado no existe." },
	405: { code: "METHOD_NOT_ALLOWED", message: "Método HTTP no permitido." },
	408: {
		code: "REQUEST_TIMEOUT",
		message: "La solicitud excedió el tiempo máximo de espera.",
	},
	409: { code: "CONFLICT", message: "Conflicto con el estado actual." },
	413: {
		code: "PAYLOAD_TOO_LARGE",
		message: "El cuerpo de la solicitud supera el tamaño permitido.",
	},
	415: {
		code: "UNSUPPORTED_MEDIA_TYPE",
		message: "Tipo de contenido no soportado.",
	},
	422: {
		code: "UNPROCESSABLE_ENTITY",
		message: "No se pudo procesar la solicitud.",
	},
	429: {
		code: "TOO_MANY_REQUESTS",
		message: "Demasiadas solicitudes. Intente nuevamente más tarde.",
	},
	502: {
		code: "BAD_GATEWAY",
		message: "Error de comunicación con un servicio externo.",
	},
	503: {
		code: "SERVICE_UNAVAILABLE",
		message: "El servicio no está disponible temporalmente.",
	},
	504: {
		code: "GATEWAY_TIMEOUT",
		message: "Un servicio externo excedió el tiempo máximo de espera.",
	},
};

const getPreservedHeaders = (
	res?: Response,
): Record<string, string> | undefined => {
	if (!res) return undefined;

	const headers: Record<string, string> = {};
	for (const name of PRESERVED_HTTP_HEADERS) {
		const value = res.headers.get(name);
		if (value) headers[name] = value;
	}

	return Object.keys(headers).length > 0 ? headers : undefined;
};

const sendError = (
	c: Context,
	status: ContentfulStatusCode,
	{
		code,
		message,
		requestId = null,
		detail = null,
		headers,
	}: ErrorResponseOptions,
) =>
	c.json(
		{
			success: false,
			message,
			code,
			statusCode: status,
			data: null,
			error: {
				requestId,
				detail,
			},
		},
		status,
		headers,
	);

const isValidationCause = (cause: unknown): cause is ValidationCause =>
	typeof cause === "object" &&
	cause !== null &&
	"issues" in cause &&
	Array.isArray(cause.issues) &&
	cause.issues.every(
		(group) =>
			typeof group === "object" &&
			group !== null &&
			"issues" in group &&
			Array.isArray(group.issues),
	);

const formatValidationIssues = (
	cause: ValidationCause,
): ValidationFieldIssue[] =>
	cause.issues.flatMap((group) =>
		group.issues.map((issue) => {
			const field = issue.path
				?.map((segment) =>
					String(
						typeof segment === "object" && segment !== null
							? segment.key
							: segment,
					),
				)
				.join(".");

			return field
				? { field, message: issue.message }
				: { message: issue.message };
		}),
	);

const getRequestLogger = (
	c: Context,
	fallbackLogger: Logger,
	requestId: string | null,
): Logger => {
	const contextLogger = c.get("logger");
	if (contextLogger) return contextLogger;

	return requestId ? fallbackLogger.child({ requestId }) : fallbackLogger;
};

/** Crea el manejador global de errores parametrizable por entorno y logger (sin log en 4xx, con log estructurado y requestId en 5xx). */
export const createErrorHandler =
	(
		nodeEnv: Env["NODE_ENV"] = env.NODE_ENV,
		fallbackLogger: Logger = defaultLogger,
	): ErrorHandler =>
	(err, c) => {
		// ============================================================
		// ERRORES DE APLICACIÓN (AppException: negocio y timeout)
		// ============================================================
		if (err instanceof AppException) {
			const isServerError = err.status >= 500;
			const requestId = isServerError ? (c.get("requestId") ?? null) : null;

			if (isServerError) {
				getRequestLogger(c, fallbackLogger, requestId).error(
					{ err, code: err.code, statusCode: err.status },
					"Application error",
				);
			}

			return sendError(c, err.status, {
				code: err.code,
				message: err.message,
				requestId,
			});
		}

		// ============================================================
		// ERRORES HTTP DE HONO (Validación, body parser, middlewares)
		// ============================================================
		if (err instanceof HTTPException) {
			// Error de validación de entrada con Valibot (400)
			if (err.status === 400 && isValidationCause(err.cause)) {
				return sendError(c, 400, {
					code: "VALIDATION_ERROR",
					message: "Los datos enviados no son válidos.",
					detail: formatValidationIssues(err.cause),
				});
			}

			// Error por cuerpo JSON malformado enviado por el cliente (400)
			if (
				err.status === 400 &&
				err.message === "Malformed JSON in request body"
			) {
				return sendError(c, 400, {
					code: "INVALID_JSON",
					message: "El cuerpo JSON enviado no es válido.",
				});
			}

			// Error por multipart/form-data malformado enviado por el cliente (400)
			if (
				err.status === 400 &&
				err.message.startsWith("Malformed FormData request")
			) {
				return sendError(c, 400, {
					code: "INVALID_FORM_DATA",
					message: "El formulario enviado no es válido.",
				});
			}

			// Error por cabecera Content-Type inválida (400)
			if (err.status === 400 && err.message === "Invalid Content-Type") {
				return sendError(c, 400, {
					code: "INVALID_CONTENT_TYPE",
					message: "La cabecera Content-Type no es válida.",
				});
			}

			// Error de validación de respuesta con Valibot (bug interno: el endpoint no cumple su esquema)
			if (err.status === 500 && isValidationCause(err.cause)) {
				const requestId = c.get("requestId") ?? null;

				getRequestLogger(c, fallbackLogger, requestId).error(
					{ issues: formatValidationIssues(err.cause) },
					"Response validation failed",
				);

				return sendError(c, 500, {
					code: "INTERNAL_SERVER_ERROR",
					message: "Ocurrió un error interno en el servidor.",
					requestId,
				});
			}

			// Otros HTTPException (ej. bearerAuth 401, csrf 403, bodyLimit 413, timeout 504, etc.)
			const isServerError = err.status >= 500;
			const requestId = isServerError ? (c.get("requestId") ?? null) : null;
			const fallback = HTTP_EXCEPTION_DEFAULTS[err.status] ?? {
				code: isServerError ? "INTERNAL_SERVER_ERROR" : "HTTP_ERROR",
				message: isServerError
					? "Ocurrió un error interno en el servidor."
					: "No se pudo completar la solicitud.",
			};

			if (isServerError) {
				getRequestLogger(c, fallbackLogger, requestId).error(
					{ err, statusCode: err.status },
					"HTTPException server error",
				);
			}

			return sendError(c, err.status, {
				code: fallback.code,
				message:
					isServerError && nodeEnv === "production"
						? fallback.message
						: err.message || fallback.message,
				requestId,
				headers: getPreservedHeaders(err.res),
			});
		}

		// ============================================================
		// ERRORES INTERNOS INESPERADOS (Con logger.error y requestId)
		// ============================================================
		const requestId = c.get("requestId") ?? null;

		getRequestLogger(c, fallbackLogger, requestId).error(
			{ err },
			"Unhandled error",
		);

		return sendError(c, 500, {
			code: "INTERNAL_SERVER_ERROR",
			message:
				nodeEnv === "production"
					? "Ocurrió un error interno en el servidor."
					: err.message || "Ocurrió un error interno en el servidor.",
			requestId,
		});
	};

/** Instancia por defecto del manejador global de errores ligada al entorno activo. */
export const errorHandler: ErrorHandler = createErrorHandler();
