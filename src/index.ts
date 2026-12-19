import { serve } from "@hono/node-server";

import app from "./app.js";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";

const SHUTDOWN_TIMEOUT_MS = 15_000;
const FLUSH_TIMEOUT_MS = 1_000;

const exitWithFlush = (code: number) => {
	setTimeout(() => process.exit(code), FLUSH_TIMEOUT_MS).unref();
	logger.flush(() => process.exit(code));
};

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
	exitWithFlush(1);
});

let isShuttingDown = false;

const shutdown = async (signal: NodeJS.Signals) => {
	if (isShuttingDown) return;
	isShuttingDown = true;

	logger.info({ signal }, "Shutdown signal received. Closing gracefully...");

	setTimeout(() => {
		logger.fatal("Graceful shutdown timed out. Forcing exit.");
		exitWithFlush(1);
	}, SHUTDOWN_TIMEOUT_MS).unref();

	try {
		await server[Symbol.asyncDispose]();
		logger.info("Server closed cleanly.");
		exitWithFlush(0);
	} catch (err) {
		logger.fatal({ err }, "Error while shutting down");
		exitWithFlush(1);
	}
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

process.on("uncaughtException", (err, origin) => {
	logger.fatal({ err, origin }, "Uncaught exception");
	exitWithFlush(1);
});

process.on("unhandledRejection", (reason) => {
	logger.fatal({ err: reason }, "Unhandled promise rejection");
	exitWithFlush(1);
});
