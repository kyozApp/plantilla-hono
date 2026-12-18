import { existsSync } from "node:fs";

if (existsSync(".env.test")) {
	process.loadEnvFile(".env.test");
}

if (process.env.NODE_ENV && process.env.NODE_ENV !== "test") {
	console.error(
		`Invalid NODE_ENV for tests: expected "test", received "${process.env.NODE_ENV}". Check your .env.test file.`,
	);
	process.exit(1);
}
