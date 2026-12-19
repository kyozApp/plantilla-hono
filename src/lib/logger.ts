import { type Logger, type LoggerOptions, pino } from "pino";

import { type Env, env } from "../env.js";

const REDACTED_FIELDS = [
	"password",
	"*.password",
	"token",
	"*.token",
	"accessToken",
	"*.accessToken",
	"refreshToken",
	"*.refreshToken",
	"secret",
	"*.secret",
	"apiKey",
	"*.apiKey",
	"authorization",
	"*.authorization",
	"cookie",
	"*.cookie",
	"headers.authorization",
	"headers.Authorization",
	"headers.cookie",
	"headers.Cookie",
	'headers["x-api-key"]',
	'headers["X-Api-Key"]',
	"*.headers.authorization",
	"*.headers.Authorization",
	"*.headers.cookie",
	"*.headers.Cookie",
	'*.headers["x-api-key"]',
	'*.headers["X-Api-Key"]',
];

type CreateLoggerOptions = {
	nodeEnv?: Env["NODE_ENV"];
	level?: Env["LOG_LEVEL"];
};

/** Crea una instancia estructurada de Pino (JSON puro en producción, pretty en desarrollo, silencioso en test). */
export const createLogger = (options: CreateLoggerOptions = {}): Logger => {
	const nodeEnv = options.nodeEnv ?? env.NODE_ENV;
	const level = options.level ?? env.LOG_LEVEL;

	const pinoOptions: LoggerOptions = {
		level,
		base: undefined,
		timestamp: pino.stdTimeFunctions.isoTime,
		redact: {
			paths: REDACTED_FIELDS,
			censor: "[REDACTED]",
		},
		...(nodeEnv === "development"
			? {
					transport: {
						target: "pino-pretty",
						options: {
							colorize: true,
							translateTime: "SYS:HH:MM:ss.l",
							ignore: "pid,hostname",
						},
					},
				}
			: {
					formatters: {
						level: (label) => ({ level: label }),
					},
				}),
	};

	return pino(pinoOptions);
};

/** Logger global reutilizable en rutas, servicios, errores, arranque y workers. */
export const logger: Logger = createLogger();

export type { Logger };
