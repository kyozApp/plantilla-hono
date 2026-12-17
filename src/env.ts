import * as v from "valibot";

const EnvSchema = v.object({
	PORT: v.pipe(
		v.string("Required"),
		v.trim(),
		v.digits("Must contain only digits"),
		v.toNumber(),
		v.integer("Must be an integer"),
		v.minValue(1, "Must be between 1 and 65535"),
		v.maxValue(65535, "Must be between 1 and 65535"),
	),
	NODE_ENV: v.picklist(
		["development", "production", "test"],
		"Must be one of: development, production, test",
	),
	CORS_ORIGIN: v.pipe(
		v.string("Required"),
		v.trim(),
		v.union([
			v.literal("*"),
			v.pipe(
				v.string(),
				v.transform((value) =>
					value
						.split(",")
						.map((origin) => origin.trim())
						.filter(Boolean),
				),
				v.array(
					v.pipe(
						v.string(),
						v.url("Must be '*' or a comma-separated list of valid URLs"),
					),
				),
				v.nonEmpty("Must be '*' or a comma-separated list of valid URLs"),
			),
		]),
	),
});

const result = v.safeParse(EnvSchema, process.env);

if (!result.success) {
	console.error("Invalid environment variables:\n");
	console.error(v.summarize(result.issues));
	process.exit(1);
}

export const env = result.output;
