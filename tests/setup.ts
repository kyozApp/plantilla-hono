import { existsSync } from "node:fs";
import { resolve } from "node:path";

const envTestPath = resolve(import.meta.dirname, "../.env.test");

if (existsSync(envTestPath)) {
	process.loadEnvFile(envTestPath);
}

if (process.env.NODE_ENV && process.env.NODE_ENV !== "test") {
	console.error(
		`Invalid NODE_ENV for tests: expected "test", received "${process.env.NODE_ENV}". Check your .env.test file or shell environment.`,
	);
	process.exit(1);
}
