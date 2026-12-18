import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { serveStatic } from "@hono/node-server/serve-static";
import type { Hono } from "hono";

const DEFAULT_STATIC_DIR = resolve(import.meta.dirname, "../../static");

/** Sirve archivos públicos bajo /static/* solo si existe la carpeta, bloqueando archivos ocultos. */
export const registerStaticFiles = (
	app: Hono,
	staticDir: string = DEFAULT_STATIC_DIR,
) => {
	if (!existsSync(staticDir)) return;

	app.use("/static/*", async (c, next) => {
		let decodedPath: string;
		try {
			decodedPath = decodeURIComponent(c.req.path);
		} catch {
			return c.notFound();
		}

		if (decodedPath.split("/").some((segment) => segment.startsWith("."))) {
			return c.notFound();
		}

		await next();

		if (c.res.status < 400) {
			c.res.headers.set("Cross-Origin-Resource-Policy", "cross-origin");
		}
	});

	app.use(
		"/static/*",
		serveStatic({
			root: staticDir,
			rewriteRequestPath: (path) => path.replace(/^\/static/, ""),
		}),
	);
};
