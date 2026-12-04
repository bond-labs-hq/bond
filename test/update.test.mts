// bond update contra un registro de npm falso y un npm falso en el PATH.

import { afterAll, afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compareVersions, installMethod, latestTag, PACKAGE } from "../cli/update.mts";
import { fakeNpm, fakeRegistry } from "./npm-fake.mts";

let latest = "9.1.0";
const registry = fakeRegistry(() => latest);
const base = `http://localhost:${registry.server.port}`;
afterAll(() => registry.server.stop(true));

let dir: string;
beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), "bond-update-"));
	latest = "9.1.0";
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const DRIVER = join(import.meta.dir, "update-driver.mts");

async function update(opts: Record<string, unknown>, args: string[] = [], env: Record<string, string> = {}) {
	const p = Bun.spawn([process.execPath, DRIVER, JSON.stringify({ base, ...opts }), ...args], {
		env: { ...process.env, BOND_HOME: join(dir, "home"), XDG_CONFIG_HOME: join(dir, "xdg"), NO_COLOR: "1", ...env },
		stdout: "pipe",
		stderr: "pipe",
	});
	const [out, err] = [await new Response(p.stdout).text(), await new Response(p.stderr).text()];
	return { code: await p.exited, out, err };
}

describe("versiones", () => {
	test("compareVersions compara números, no texto", () => {
		expect(compareVersions("v1.0.10", "1.0.9")).toBeGreaterThan(0);
		expect(compareVersions("1.1.0", "v1.1.0")).toBe(0);
		expect(compareVersions("1.0.2", "2.0.0")).toBeLessThan(0);
	});

	test("el paquete es @bond-labs-hq/bond", () => {
		expect(PACKAGE).toBe("@bond-labs-hq/bond");
	});

	test("latestTag lee la etiqueta latest de npm, no la de otras etiquetas", async () => {
		expect(await latestTag(base)).toBe("v9.1.0");
	});

	test("latestTag falla con claridad si el paquete no está en el registro", async () => {
		expect(latestTag(`${base}/otro`)).rejects.toThrow("@bond-labs-hq/bond");
	});
});

describe("cómo se instaló", () => {
	test("installMethod distingue código, npx y npm", () => {
		expect(installMethod("/repo/bond/cli/main.mts", true)).toBe("source");
		expect(installMethod("/home/u/.npm/_npx/0a1b2c/node_modules/@bond-labs-hq/bond/bin/bond.mjs", false)).toBe("npx");
		expect(installMethod("C:\\Users\\u\\AppData\\Local\\npm-cache\\_npx\\0a1b\\node_modules\\@bond-labs-hq\\bond\\bin\\bond.mjs", false)).toBe("npx");
		expect(installMethod("/usr/local/bin/bond", false)).toBe("npm");
		expect(installMethod("C:\\Users\\u\\AppData\\Roaming\\npm\\node_modules\\@bond-labs-hq\\bond\\bin\\bond.mjs", false)).toBe("npm");
	});
});

// El npm falso es un script de shell.
describe.skipIf(process.platform === "win32")("bond update con npm", () => {
	test("instala la última versión con npm i -g, a la vista", async () => {
		const npm = fakeNpm(dir);
		const r = await update({ method: "npm", script: npm.script }, [], npm.env);
		expect(r.code).toBe(0);
		expect(npm.log()).toBe(`npm i -g ${PACKAGE}@9.1.0\n`);
		expect(r.out).toContain(`$ npm i -g ${PACKAGE}@9.1.0`);
		expect(r.out).toContain("added 1 package");
		expect(r.out + r.err).toContain("bond 9.1.0 instalado con npm");
		expect(npm.version()).toBe("9.1.0");
	});

	test("--version instala esa versión", async () => {
		const npm = fakeNpm(dir);
		expect((await update({ method: "npm", script: npm.script }, ["--version", "v9.0.5"], npm.env)).code).toBe(0);
		expect(npm.log()).toBe(`npm i -g ${PACKAGE}@9.0.5\n`);
	});

	test("--check y --dry-run no llaman a npm", async () => {
		const npm = fakeNpm(dir);
		const check = await update({ method: "npm", script: npm.script }, ["--check"], npm.env);
		expect(check.code).toBe(0);
		expect(check.out).toContain("→ 9.1.0");
		const dry = await update({ method: "npm", script: npm.script }, ["--dry-run"], npm.env);
		expect(dry.code).toBe(0);
		expect(dry.out).toContain(`[dry-run] ejecutaría npm i -g ${PACKAGE}@9.1.0`);
		expect(npm.log()).toBe("");
	});

	test("si npm falla, se ve su error y bond sale con error", async () => {
		const npm = fakeNpm(dir, { fail: true });
		const r = await update({ method: "npm", script: npm.script }, [], npm.env);
		expect(r.code).not.toBe(0);
		expect(r.err).toContain("EACCES");
		expect(r.err).toContain(`falló npm i -g ${PACKAGE}@9.1.0`);
	});

	test("si npm instala en otro prefijo, no dice que ha actualizado", async () => {
		const npm = fakeNpm(dir, { installs: "9.0.0" });
		const r = await update({ method: "npm", script: npm.script }, [], npm.env);
		expect(r.code).not.toBe(0);
		expect(r.err).toContain("otro prefijo global");
		expect(r.out + r.err).not.toContain("instalado con npm");
	});
});

describe("bond update sin npm global", () => {
	test("con npx dice el comando de npx con el paquete nuevo", async () => {
		const r = await update({ method: "npx" });
		expect(r.code).toBe(0);
		expect(r.out).toContain(`npx -y ${PACKAGE}@9.1.0`);
		expect(r.out).toContain(`npm i -g ${PACKAGE}`);
	});

	test("desde el código dice el git pull", async () => {
		const r = await update({ method: "source" });
		expect(r.code).toBe(0);
		expect(r.out).toContain("git -C");
	});

	test("ya en la última, no hace nada", async () => {
		latest = "0.0.1";
		const r = await update({ method: "npm" });
		expect(r.code).toBe(0);
		expect(r.out).toContain("más nuevo que la última versión publicada");
	});
});
