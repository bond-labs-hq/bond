// Paquetes de pi que bond integra durante `bond setup`: se instalan con `pi install npm:...`
// en el ámbito personal (la declaración queda en ~/.pi/agent/settings.json y el paquete bajo
// ~/.pi/agent/npm). Idempotente como el resto del setup: lo que ya está declarado no se
// reinstala; un fallo de instalación es un aviso, no un corte (se reintenta en el siguiente
// bond setup). Los pines van fijados aquí y se actualizan al preparar la release, como
// SUGGESTIONS_PACKAGE.

import { isPackageDeclared, readJsonFile, suggestionPaths, type InstallResult } from "./suggestions.mts";
import { act, run, which } from "./util.mts";

/** /clear y /c para pi: borra el contexto de la conversación y arranca sesión nueva con recarga en caliente. */
export const CLEAR_PACKAGE = "npm:pi-clear@0.1.1";
/** Nombre npm sin versión: así se reconoce el paquete ya declarado en la config de pi. */
export const CLEAR_NAME = "pi-clear";

/** Instala un paquete npm en el ámbito personal de pi. Sin pi o sin red: aviso, no fallo. */
export function installPiPackage(pkg: string): InstallResult {
	const bin = which("pi");
	if (!bin) return { ok: false, message: "pi no está en el PATH" };
	const r = run(bin, ["install", pkg], { timeout: 180_000 });
	if (r.status !== 0) {
		const last = (r.stderr || r.stdout || "").trim().split("\n").filter(Boolean).pop() ?? `status ${r.status}`;
		return { ok: false, message: `pi install salió con ${r.status}: ${last}` };
	}
	return { ok: true, message: "" };
}

export interface ClearContextResult {
	/** El paquete quedó instalado en esta pasada, ya estaba declarado, o no (fallo o dry-run). */
	installed: boolean;
	notes: string[];
}

/** Deja pi-clear instalado en el ámbito personal de pi (comandos /clear y /c). */
export function applyClearContext(opts: { settingsPath?: string; install?: (pkg: string) => InstallResult } = {}): ClearContextResult {
	const settingsPath = opts.settingsPath ?? suggestionPaths().piSettings;
	const notes: string[] = [];
	if (isPackageDeclared(readJsonFile(settingsPath), CLEAR_NAME)) {
		notes.push(`${CLEAR_NAME} ya estaba declarado en la config de pi`);
		return { installed: true, notes };
	}
	let res: InstallResult | undefined;
	act(`pi install ${CLEAR_PACKAGE}`, () => {
		res = (opts.install ?? installPiPackage)(CLEAR_PACKAGE);
	});
	if (res && !res.ok) notes.push(res.message);
	return { installed: res?.ok === true, notes };
}
