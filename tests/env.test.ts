import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseEnv } from "../src/env.js";

const baseEnv = {
	PORT: "8001",
	NODE_ENV: "development",
	CORS_ORIGIN: "*",
};

describe("parseEnv", () => {
	it("falla si faltan variables obligatorias (PORT, NODE_ENV, CORS_ORIGIN)", () => {
		assert.equal(parseEnv({}).success, false);
		assert.equal(
			parseEnv({ NODE_ENV: "development", CORS_ORIGIN: "*" }).success,
			false,
		);
		assert.equal(parseEnv({ PORT: "8001", CORS_ORIGIN: "*" }).success, false);
		assert.equal(
			parseEnv({ PORT: "8001", NODE_ENV: "development" }).success,
			false,
		);
	});

	it("habilita ENABLE_DOCS y aplica LOG_LEVEL por defecto en development y test", () => {
		const dev = parseEnv(baseEnv);
		assert.equal(dev.success, true);
		if (dev.success) {
			assert.equal(dev.output.PORT, 8001);
			assert.equal(dev.output.NODE_ENV, "development");
			assert.equal(dev.output.CORS_ORIGIN, "*");
			assert.equal(dev.output.ENABLE_DOCS, true);
			assert.equal(dev.output.LOG_LEVEL, "debug");
		}

		const test = parseEnv({ ...baseEnv, NODE_ENV: "test" });
		assert.equal(test.success, true);
		if (test.success) {
			assert.equal(test.output.ENABLE_DOCS, true);
			assert.equal(test.output.LOG_LEVEL, "silent");
		}
	});

	it("acepta orígenes HTTP/HTTPS explícitos y usa defaults de producción (ENABLE_DOCS=false, LOG_LEVEL=info)", () => {
		const result = parseEnv({
			PORT: "3000",
			NODE_ENV: "production",
			CORS_ORIGIN: "http://localhost:4321, https://app.example.com",
		});

		assert.equal(result.success, true);
		if (!result.success) return;

		assert.equal(result.output.PORT, 3000);
		assert.deepEqual(result.output.CORS_ORIGIN, [
			"http://localhost:4321",
			"https://app.example.com",
		]);
		assert.equal(result.output.ENABLE_DOCS, false);
		assert.equal(result.output.LOG_LEVEL, "info");
	});

	it("permite sobreescribir LOG_LEVEL y rechaza niveles inválidos", () => {
		const custom = parseEnv({ ...baseEnv, LOG_LEVEL: "warn" });
		assert.equal(custom.success, true);
		if (custom.success) {
			assert.equal(custom.output.LOG_LEVEL, "warn");
		}

		assert.equal(parseEnv({ ...baseEnv, LOG_LEVEL: "verbose" }).success, false);
	});

	it("permite habilitar docs explícitamente en producción con ENABLE_DOCS=true", () => {
		const result = parseEnv({
			PORT: "3000",
			NODE_ENV: "production",
			CORS_ORIGIN: "https://app.example.com",
			ENABLE_DOCS: "true",
		});

		assert.equal(result.success, true);
		if (!result.success) return;

		assert.equal(result.output.ENABLE_DOCS, true);
	});

	it("rechaza CORS_ORIGIN=* en producción apuntando el error a CORS_ORIGIN incluso si falla otro campo", () => {
		const result = parseEnv({
			PORT: "abc",
			NODE_ENV: "production",
			CORS_ORIGIN: "*",
		});

		assert.equal(result.success, false);
		if (result.success) return;

		const paths = result.issues.map((issue) =>
			issue.path?.map((segment) => String(segment.key)).join("."),
		);
		assert.ok(paths.includes("PORT"));
		assert.ok(paths.includes("CORS_ORIGIN"));
	});

	it("rechaza orígenes CORS con barra final, path, esquema no HTTP o vacíos", () => {
		for (const invalidOrigin of [
			"https://app.example.com/",
			"https://app.example.com/api",
			"https://app.example.com,",
			"https://app.example.com, ,https://other.example.com",
			"ftp://app.example.com",
			"no-es-url",
			" , , ",
		]) {
			const result = parseEnv({ ...baseEnv, CORS_ORIGIN: invalidOrigin });
			assert.equal(result.success, false, `Debió rechazar: ${invalidOrigin}`);
		}
	});

	it("rechaza PORT fuera de rango o no numérico sin errores duplicados", () => {
		assert.equal(parseEnv({ ...baseEnv, PORT: "0" }).success, false);
		assert.equal(parseEnv({ ...baseEnv, PORT: "70000" }).success, false);

		const nonNumeric = parseEnv({ ...baseEnv, PORT: "abc" });
		assert.equal(nonNumeric.success, false);
		if (!nonNumeric.success) {
			assert.equal(nonNumeric.issues.length, 1);
			assert.equal(nonNumeric.issues[0].message, "Must contain only digits");
		}
	});
});
