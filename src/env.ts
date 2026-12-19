import * as v from "valibot";

const isValidCorsOrigin = (value: string): boolean => {
	const url = URL.parse(value);
	if (!url) return false;

	return (
		(url.protocol === "http:" || url.protocol === "https:") &&
		url.origin === value
	);
};

export const EnvSchema = v.pipe(
	v.object({
		PORT: v.config(
			v.pipe(
				v.string(),
				v.trim(),
				v.digits("Must contain only digits"),
				v.toNumber(),
				v.integer("Must be an integer"),
				v.minValue(1, "Must be between 1 and 65535"),
				v.maxValue(65535, "Must be between 1 and 65535"),
			),
			{ abortPipeEarly: true },
		),
		NODE_ENV: v.picklist(
			["development", "production", "test"],
			"Must be one of: development, production, test",
		),
		CORS_ORIGIN: v.pipe(
			v.string(),
			v.trim(),
			v.union([
				v.literal("*"),
				v.pipe(
					v.string(),
					v.nonEmpty("Must be '*' or at least one valid HTTP(S) origin"),
					v.transform((value) =>
						value.split(",").map((origin) => origin.trim()),
					),
					v.array(
						v.pipe(
							v.string(),
							v.check(
								isValidCorsOrigin,
								"Must be a valid HTTP(S) origin without trailing slash or path (e.g. https://example.com)",
							),
						),
					),
				),
			]),
		),
		ENABLE_DOCS: v.optional(
			v.pipe(
				v.string(),
				v.trim(),
				v.parseBoolean(
					{ truthy: ["true"], falsy: ["false"] },
					"Must be 'true' or 'false'",
				),
			),
		),
		LOG_LEVEL: v.optional(
			v.pipe(
				v.string(),
				v.trim(),
				v.picklist(
					["fatal", "error", "warn", "info", "debug", "trace", "silent"],
					"Must be one of: fatal, error, warn, info, debug, trace, silent",
				),
			),
		),
	}),
	v.forward(
		v.partialCheck(
			[["NODE_ENV"], ["CORS_ORIGIN"]],
			(input) =>
				!(input.NODE_ENV === "production" && input.CORS_ORIGIN === "*"),
			"CORS_ORIGIN cannot be '*' in production. Specify explicit origins.",
		),
		["CORS_ORIGIN"],
	),
	v.transform((input) => ({
		...input,
		ENABLE_DOCS: input.ENABLE_DOCS ?? input.NODE_ENV !== "production",
		LOG_LEVEL:
			input.LOG_LEVEL ??
			(input.NODE_ENV === "test"
				? "silent"
				: input.NODE_ENV === "production"
					? "info"
					: "debug"),
	})),
);

export const parseEnv = (source: Record<string, string | undefined>) =>
	v.safeParse(EnvSchema, source);

const result = parseEnv(process.env);

if (!result.success) {
	console.error("Invalid environment variables:\n");
	console.error(v.summarize(result.issues));
	process.exit(1);
}

export const env = result.output;

export type Env = typeof env;
