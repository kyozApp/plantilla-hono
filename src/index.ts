import { serve } from "@hono/node-server";

import app from "./app.js";
import { env } from "./env.js";

const SHUTDOWN_TIMEOUT_MS = 15_000;

const server = serve(
	{
		fetch: app.fetch,
		port: env.PORT,
	},
	(info) => {
		console.log(`Server is running on http://localhost:${info.port}`);
	},
);

let isShuttingDown = false;

const shutdown = async (signal: NodeJS.Signals) => {
	if (isShuttingDown) return;
	isShuttingDown = true;

	console.log(`Received ${signal}. Shutting down gracefully...`);

	setTimeout(() => {
		console.error("Graceful shutdown timed out. Forcing exit.");
		process.exit(1);
	}, SHUTDOWN_TIMEOUT_MS).unref();

	try {
		await server[Symbol.asyncDispose]();
		console.log("Server closed cleanly.");
		process.exit(0);
	} catch (err) {
		console.error("Error while shutting down:", err);
		process.exit(1);
	}
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
