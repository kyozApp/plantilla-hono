import { serve } from "@hono/node-server";

import app from "./app.js";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";

const SHUTDOWN_TIMEOUT_MS = 15_000;

const server = serve(
	{
		fetch: app.fetch,
		port: env.PORT,
	},
	(info) => {
		logger.info(
			{ port: info.port, env: env.NODE_ENV },
			`Server is running on http://localhost:${info.port}`,
		);
	},
);

server.on("error", (err: NodeJS.ErrnoException) => {
	logger.fatal({ err, port: env.PORT }, "Failed to start server");
	logger.flush();
	process.exit(1);
});

let isShuttingDown = false;

const shutdown = async (signal: NodeJS.Signals) => {
	if (isShuttingDown) return;
	isShuttingDown = true;

	logger.info({ signal }, "Shutdown signal received. Closing gracefully...");

	setTimeout(() => {
		logger.fatal("Graceful shutdown timed out. Forcing exit.");
		logger.flush();
		process.exit(1);
	}, SHUTDOWN_TIMEOUT_MS).unref();

	try {
		await server[Symbol.asyncDispose]();
		logger.info("Server closed cleanly.");
		logger.flush();
		process.exit(0);
	} catch (err) {
		logger.fatal({ err }, "Error while shutting down");
		logger.flush();
		process.exit(1);
	}
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
