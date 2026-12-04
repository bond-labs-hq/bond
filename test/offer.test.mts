// offerUpdate(): el aviso de versión nueva al arrancar, contra un registro de npm falso.
// Cada caso corre en su proceso (test/offer-driver.mts) con un BOND_HOME temporal.

import { afterAll, afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fakeNpm, fakeRegistry } from "./npm-fake.mts";

let latest = "v9.1.0";
const registry = fakeRegistry(() => latest.slice(1));
const base = `http://localhost:${registry.server.port}`;
afterAll(() => registry.server.stop(true));

let home: string;
let xdg: string;
beforeEach(() => {
	home = mkdtempSync(join(tmpdir(), "bond-offer-"));
	// XDG_CONFIG_HOME aparte: sin ello, migrateLegacy() copia el ~/.config/bond real de la
	// maquina dentro del BOND_HOME temporal y los tests ven una config que no han escrito.
	xdg = mkdtempSync(join(tmpdir(), "bond-offer-xdg-"));
	latest = "v9.1.0";
	registry.hits = 0;
});
afterEach(() => {
	rmSync(home, { recursive: true, force: true });
	rmSync(xdg, { recursive: true, force: true });
});

const HOUR = 3_600_000;
const T0 = Date.parse("2026-10-22T08:00:00Z");

async function offer(opts: Record<string, unknown> = {}, env: Record<string, string> = {}) {
	const p = Bun.spawn([process.execPath, join(import.meta.dir, "offer-driver.mts"), JSON.stringify({ base, now: T0, interactive: true, method: "npm", ...opts })], {
		env: { ...process.env, BOND_NO_UPDATE: "", BOND_HOME: home, XDG_CONFIG_HOME: xdg, NO_COLOR: "1", ...env },
		stdout: "pipe",
		stderr: "pipe",
	});
	const [out, err] = [await new Response(p.stdout).text(), await new Response(p.stderr).text()];
	await p.exited;
	return { result: /RESULT=(\w+)/.exec(out)?.[1], out, err };
}

const state = () => JSON.parse(readFileSync(join(home, "state.json"), "utf8")).update;
const config = () => readFileSync(join(home, "config.toml"), "utf8");

describe("cuándo mira", () => {
	test("el primer arranque con release nueva pregunta y guarda la consulta", async () => {
		const r = await offer();
		expect(r.result).toBe("later");
		expect(r.out).toContain("1) Actualizar ahora");
		expect(r.out).toContain("2) Omitir la 9.1.0");
		expect(r.out).toContain("3) No volver a preguntar");
		expect(state()).toEqual({ checkedAt: new Date(T0).toISOString(), latest: "v9.1.0" });
		expect(registry.hits).toBe(1);
	});

	test("dentro de las 24 h no toca la red; pasadas, vuelve a mirar", async () => {
		await offer();
		expect((await offer({ now: T0 + 23 * HOUR })).result).toBe("throttled");
		expect(registry.hits).toBe(1);
		expect((await offer({ now: T0 + 25 * HOUR })).result).toBe("later");
		expect(registry.hits).toBe(2);
	});

	test("BOND_NO_UPDATE=1 no mira", async () => {
		expect((await offer({}, { BOND_NO_UPDATE: "1" })).result).toBe("off");
		expect(registry.hits).toBe(0);
		expect(existsSync(join(home, "state.json"))).toBe(false);
	});

	test("sin red, el arranque sigue en silencio", async () => {
		const r = await offer({ base: "http://127.0.0.1:9" });
		expect(r.result).toBe("offline");
		expect(r.out + r.err).not.toContain("aviso");
		expect(state().checkedAt).toBe(new Date(T0).toISOString());
	});

	test("si el registro no responde, se deja a los ~2 s", async () => {
		const start = Date.now();
		expect((await offer({ base: `${base}/hang` })).result).toBe("offline");
		expect(Date.now() - start).toBeLessThan(5000);
	});

	test("sin versión nueva no dice nada", async () => {
		latest = "v0.0.1";
		const r = await offer();
		expect(r.result).toBe("current");
		expect(r.out).not.toContain("Actualizar");
	});

	test("sin terminal no pregunta: solo avisa", async () => {
		const r = await offer({ interactive: false });
		expect(r.result).toBe("informed");
		expect(r.err).toContain("9.1.0 disponible");
		expect(r.out).not.toContain("1) Actualizar ahora");
	});
});

describe("respuestas", () => {
	test("«2» omite esa versión; la siguiente sí se ofrece", async () => {
		expect((await offer({ answer: "2" })).result).toBe("skip");
		expect(state().skipped).toBe("v9.1.0");
		expect((await offer({ now: T0 + 25 * HOUR })).result).toBe("skipped");
		latest = "v9.2.0";
		expect((await offer({ now: T0 + 50 * HOUR })).result).toBe("later");
	});

	test("«3» deja auto = false y no vuelve a preguntar", async () => {
		expect((await offer({ answer: "3" })).result).toBe("never");
		expect(config()).toContain("[update]\nauto = false");
		expect((await offer({ now: T0 + 25 * HOUR })).result).toBe("off");
		expect(registry.hits).toBe(1);
	});

	test("«3» respeta el resto de config.toml, comentarios incluidos", async () => {
		const before = '# mi comentario\nagents = ["pi"]\n\n[update]\nauto = true # otro\n\n[providers.halo]\nbase_url = "http://h/v1"\n';
		writeFileSync(join(home, "config.toml"), before);
		await offer({ answer: "3" });
		expect(config()).toBe(before.replace("auto = true # otro", "auto = false"));
	});

	test("«1» desde el código solo dice el comando", async () => {
		const r = await offer({ answer: "1", method: "source" });
		expect(r.result).toBe("manual");
		expect(r.out).toContain("git -C");
	});

	test("«1» con npx da el comando de npx de la versión", async () => {
		const r = await offer({ answer: "1", method: "npx" });
		expect(r.result).toBe("manual");
		expect(r.out).toContain("npx -y @bond-labs-hq/bond@9.1.0");
	});
});

// El npm falso es un script de shell.
describe.skipIf(process.platform === "win32")("«1» con npm", () => {
	test("corre npm i -g a la vista e instala la versión nueva", async () => {
		const npm = fakeNpm(home);
		const r = await offer({ answer: "1", script: npm.script }, npm.env);
		expect(r.result).toBe("updated");
		expect(npm.log()).toBe("npm i -g @bond-labs-hq/bond@9.1.0\n");
		expect(r.out).toContain("added 1 package");
		expect(npm.version()).toBe("9.1.0");
	});

	test("si npm falla, se ve su error, no cambia nada y el arranque sigue", async () => {
		const npm = fakeNpm(home, { fail: true });
		const r = await offer({ answer: "1", script: npm.script }, npm.env);
		expect(r.result).toBe("failed");
		expect(r.err).toContain("EACCES");
		expect(r.err).toContain("falló npm i -g");
		expect(r.err).toContain("Sigues con bond");
		expect(npm.version()).toBe("9.0.0");
		expect(state()).toEqual({ checkedAt: new Date(T0).toISOString(), latest: "v9.1.0" });
		expect(existsSync(join(home, "config.toml")) ? config() : "").not.toContain("auto = false");
	});

	test("si npm instala en otro prefijo, no dice que ha actualizado", async () => {
		const npm = fakeNpm(home, { installs: "9.0.0" });
		const r = await offer({ answer: "1", script: npm.script }, npm.env);
		expect(r.result).toBe("failed");
		expect(r.err).toContain("otro prefijo global");
	});
});
