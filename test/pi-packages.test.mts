// /clear y /c en pi: applyClearContext deja el paquete pi-clear instalado en el ámbito
// personal (o ya declarado), sin volver a instalar lo que está y sin cortar ante un fallo.

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CLEAR_NAME, CLEAR_PACKAGE, applyClearContext } from "../cli/pi-packages.mts";

describe("pi-clear (comandos /clear y /c)", () => {
	let dir: string;
	let settingsPath: string;
	let installs: string[];
	const okInstall = (pkg: string) => {
		installs.push(pkg);
		return { ok: true, message: "" };
	};

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "bond-clear-"));
		settingsPath = join(dir, "pi-settings.json");
		installs = [];
	});

	afterEach(() => rmSync(dir, { recursive: true, force: true }));

	test("el pin va fijado a una versión concreta", () => {
		expect(CLEAR_PACKAGE).toMatch(/^npm:pi-clear@\d+\.\d+\.\d+$/);
		expect(CLEAR_NAME).toBe("pi-clear");
	});

	test("instala el paquete fijado cuando no estaba declarado", () => {
		const r = applyClearContext({ settingsPath, install: okInstall });
		expect(r.installed).toBe(true);
		expect(installs).toEqual([CLEAR_PACKAGE]);
		expect(r.notes).toEqual([]);
	});

	test("si ya estaba declarado no vuelve a instalar", () => {
		writeFileSync(settingsPath, JSON.stringify({ packages: [{ source: "npm:pi-clear@0.1.1" }] }));
		const r = applyClearContext({ settingsPath, install: okInstall });
		expect(r.installed).toBe(true);
		expect(installs).toEqual([]);
		expect(r.notes.join(" ")).toContain("ya estaba declarado");
	});

	test("un fallo al instalar no corta: avisa", () => {
		const r = applyClearContext({
			settingsPath,
			install: (pkg) => {
				installs.push(pkg);
				return { ok: false, message: "sin red" };
			},
		});
		expect(r.installed).toBe(false);
		expect(r.notes.join(" ")).toContain("sin red");
	});

	test("dry-run no instala", async () => {
		const { setDryRun } = await import("../cli/util.mts");
		setDryRun(true);
		try {
			const r = applyClearContext({ settingsPath, install: okInstall });
			expect(installs).toEqual([]);
			expect(r.installed).toBe(false);
		} finally {
			setDryRun(false);
		}
	});
});
