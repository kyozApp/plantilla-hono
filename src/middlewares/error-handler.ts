import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";

import { env } from "../env.js";
import { AppException } from "../lib/app-exception.js";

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

const isValidationCause = (cause: unknown): cause is ValidationCause =>
	typeof cause === "object" &&
	cause !== null &&
	"issues" in cause &&
	Array.isArray(cause.issues);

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

/** Maneja errores controlados del cliente (sin log) y errores del servidor 500 (con log y requestId). */
export const errorHandler: ErrorHandler = (err, c) => {
	// ============================================================
	// ERRORES DEL CLIENTE / CONTROLADOS (Sin console.error)
	// ============================================================

	// Errores de negocio (*.errors.ts) y timeout (AppException)
	if (err instanceof AppException) {
		return c.json(
			{
				success: false,
				message: err.message,
				code: err.code,
				statusCode: err.status,
				data: null,
				error: {
					requestId: null,
					detail: null,
				},
			},
			err.status,
		);
	}

	if (err instanceof HTTPException) {
		// Error de validación de entrada con Valibot (400)
		if (err.status === 400 && isValidationCause(err.cause)) {
			return c.json(
				{
					success: false,
					message: "Los datos enviados no son válidos.",
					code: "VALIDATION_ERROR",
					statusCode: 400,
					data: null,
					error: {
						requestId: null,
						detail: formatValidationIssues(err.cause),
					},
				},
				400,
			);
		}

		// Error por cuerpo JSON malformado enviado por el cliente (400)
		if (
			err.status === 400 &&
			err.message === "Malformed JSON in request body"
		) {
			return c.json(
				{
					success: false,
					message: "El cuerpo JSON enviado no es válido.",
					code: "INVALID_JSON",
					statusCode: 400,
					data: null,
					error: {
						requestId: null,
						detail: null,
					},
				},
				400,
			);
		}

		// Error por multipart/form-data malformado enviado por el cliente (400)
		if (
			err.status === 400 &&
			err.message.startsWith("Malformed FormData request")
		) {
			return c.json(
				{
					success: false,
					message: "El formulario enviado no es válido.",
					code: "INVALID_FORM_DATA",
					statusCode: 400,
					data: null,
					error: {
						requestId: null,
						detail: null,
					},
				},
				400,
			);
		}

		// Error por cabecera Content-Type inválida (400)
		if (err.status === 400 && err.message === "Invalid Content-Type") {
			return c.json(
				{
					success: false,
					message: "La cabecera Content-Type no es válida.",
					code: "INVALID_CONTENT_TYPE",
					statusCode: 400,
					data: null,
					error: {
						requestId: null,
						detail: null,
					},
				},
				400,
			);
		}
	}

	// ============================================================
	// ERRORES DEL SERVIDOR (Con console.error y requestId)
	// ============================================================

	const requestId = c.get("requestId");

	// Error de validación de respuesta con Valibot (bug interno: el endpoint no cumple su esquema)
	if (
		err instanceof HTTPException &&
		err.status === 500 &&
		isValidationCause(err.cause)
	) {
		console.error(
			`[${requestId}] Response validation failed:`,
			formatValidationIssues(err.cause),
		);

		return c.json(
			{
				success: false,
				message: "Ocurrió un error interno en el servidor.",
				code: "INTERNAL_SERVER_ERROR",
				statusCode: 500,
				data: null,
				error: {
					requestId,
					detail: null,
				},
			},
			500,
		);
	}

	// Error interno inesperado del servidor (bug, caída de BD, fallo de red, etc.)
	console.error(`[${requestId}] Unhandled error:`, err);

	return c.json(
		{
			success: false,
			message:
				env.NODE_ENV === "production"
					? "Ocurrió un error interno en el servidor."
					: err.message || "Ocurrió un error interno en el servidor.",
			code: "INTERNAL_SERVER_ERROR",
			statusCode: 500,
			data: null,
			error: {
				requestId,
				detail: null,
			},
		},
		500,
	);
};
