// `bond update`: pone bond al día con npm, la única forma en que se distribuye. La última versión
// es la etiqueta latest de @bond-labs-hq/bond en el registro de npm; con la instalación global de
// npm corre `npm i -g @bond-labs-hq/bond@X.Y.Z` a la vista; con npx o desde el código dice el
// comando.
//
// offerUpdate(): al abrir el puesto de trabajo (bond, bond dev, bond team), mira una vez al día
// si hay versión nueva y pregunta: actualizar ahora, omitir esa versión o no volver a preguntar.
// Con «1» corre npm; sin respuesta no toca nada; sin terminal solo avisa.
//
// refreshRuntime(): en cada arranque desde el paquete, reenlaza lo que apunta a los ficheros de
// otra versión (~/.bond/pi, skills globales) y borra los de las versiones viejas en
// ~/.bond/runtime.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync, statSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { t } from "./messages.mts";
import { BOND_HOME, ensureBondLink, FROM_SOURCE, VERSION } from "./runtime.mts";
import { caution, COPY_MARK, copyPath, die, dim, isCopyOf, isDryRun, linkTarget, log, ok, REPO_DIR, run, samePath, warn } from "./util.mts";

export const updateHelp = (): string => t("update.help");
export const UPDATE_HELP = updateHelp();

/** El paquete de npm de bond. */
export const PACKAGE = "@bond-labs-hq/bond";

/** Registro de npm; BOND_REGISTRY_URL lo cambia (pruebas, espejos). */
const registry = () => (process.env.BOND_REGISTRY_URL || "https://registry.npmjs.org").replace(/\/+$/, "");

/** Compara dos versiones X.Y.Z (con o sin "v"): <0, 0 o >0. */
export function compareVersions(a: string, b: string): number {
	const parts = (v: string) => v.replace(/^v/, "").split(/[.-]/).slice(0, 3).map((n) => Number.parseInt(n, 10) || 0);
	const [x, y] = [parts(a), parts(b)];
	for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
	return 0;
}

/**
 * Última versión publicada en npm (etiqueta latest), como tag vX.Y.Z. Se mira en npm y no en las
 * releases de GitHub: la release sale antes de que se apruebe el paquete en el staging de npm.
 */
export async function latestTag(base = registry(), signal?: AbortSignal): Promise<string> {
	const r = await fetch(`${base}/-/package/${PACKAGE}/dist-tags`, { signal });
	let latest: unknown;
	try {
		latest = r.ok ? ((await r.json()) as { latest?: unknown }).latest : undefined;
	} catch {
		// No es JSON: como si no estuviera.
	}
	if (typeof latest !== "string" || !/^\d+\.\d+\.\d+/.test(latest)) throw new Error(t("update.err_not_found", { pkg: PACKAGE, base, status: r.status }));
	return `v${latest}`;
}

export type Method = "npm" | "npx" | "source";

/** Cómo se ejecuta este bond: desde el código, con npx (su caché, _npx) o instalado con npm. */
export function installMethod(script = process.argv[1] ?? "", fromSource = FROM_SOURCE): Method {
	if (fromSource) return "source";
	return /[\\/]_npx[\\/]/.test(script) ? "npx" : "npm";
}

/**
 * ~/.bond/pi y los skills globales que apuntan a los ficheros de otra
 * versión pasan a los de esta, y se borran las versiones viejas de ~/.bond/runtime.
 */
export async function refreshRuntime(): Promise<void> {
	if (FROM_SOURCE) return;
	const runtimes = join(BOND_HOME, "runtime");
	if (linkTarget(join(BOND_HOME, "pi")) !== undefined) await ensureBondLink();
	const { globalSkillsDir, globalSkillTargets } = await import("./setup.mts");
	for (const name of readdirSync(globalSkillsDir())) {
		const src = join(globalSkillsDir(), name);
		for (const dest of globalSkillTargets(name)) {
			const target = linkTarget(dest);
			if (target !== undefined && target.startsWith(runtimes) && !samePath(dest, src)) {
				rmSync(dest);
				symlinkSync(src, dest);
			} else if (existsSync(join(dest, COPY_MARK)) && !isCopyOf(src, dest)) copyPath(src, dest);
		}
	}
	let versions: string[] = [];
	try {
		versions = readdirSync(runtimes);
	} catch {
		return;
	}
	// Las .tmp-<pid> pueden ser de otro bond extrayendo ahora: solo se borran pasada una hora.
	const stale = (p: string) => Date.now() - statSync(p).mtimeMs > 3_600_000;
	for (const v of versions) {
		if (v === VERSION || !/^\d+\.\d+\.\d+/.test(v)) continue;
		if (v.includes(".tmp-") && !stale(join(runtimes, v))) continue;
		try {
			rmSync(join(runtimes, v), { recursive: true, force: true });
		} catch {
			// En uso (Windows): la próxima vez.
		}
	}
}

/** Comando para actualizar a mano cuando bond no lo hace solo. */
function manualCommand(method: Exclude<Method, "npm">, version: string): string {
	if (method === "source") return t("update.manual_source", { dir: REPO_DIR });
	return t("update.manual_npx", { pkg: PACKAGE, version });
}

/**
 * Instala `version` con npm (instalación global), con la salida de npm a la vista. Comprueba
 * después que `script` (este bond) da esa versión: si npm instala en otro prefijo (otro Node,
 * nvm), este bond seguiría siendo el viejo. Si algo falla, lanza el error.
 */
export function installNpm(version: string, script = process.argv[1] ?? ""): void {
	const args = ["i", "-g", `${PACKAGE}@${version}`];
	const cmd = `npm ${args.join(" ")}`;
	console.log(dim(`  $ ${cmd}`));
	const r = spawnSync("npm", args, { stdio: "inherit", shell: process.platform === "win32" });
	if (r.status !== 0) throw new Error(t("update.err_npm_failed", { cmd, detail: r.error ? `: ${r.error.message}` : ` (status ${r.status ?? r.signal})` }));
	const got = run(process.execPath, [script, "--version"]).stdout.trim();
	if (got !== version) throw new Error(t("update.err_npm_stale", { version, script, got: got || t("update.nothing") }));
	log(t("update.installed_npm", { version }));
}

/** `bond update`. `o` fija el método y el script (pruebas); por defecto, los de este bond. */
export async function update(args: string[], o: { method?: Method; script?: string; base?: string } = {}): Promise<void> {
	let check = false;
	let force = false;
	let asked: string | undefined;
	let skip: string | undefined;
	let skipReset = false;
	for (let i = 0; i < args.length; i++) {
		const a = args[i];
		if (a === "--check") check = true;
		else if (a === "--force") force = true;
		else if (a === "--version") asked = args[++i] ?? die(t("update.opt_version_val"));
		else if (a === "--skip") skip = args[++i] ?? die(t("update.opt_skip_val"));
		else if (a === "--skip-reset") skipReset = true;
		else if (a !== "--dry-run") die(t("update.unknown_opt", { opt: a }));
	}
	if (skip !== undefined || skipReset) {
		if (skip !== undefined && skipReset) die(t("update.err_skip_conflict"));
		if (check || force || asked) die(t("update.err_skip_with_other", { flag: skipReset ? "--skip-reset" : "--skip" }));
		return skipVersion(skip);
	}

	let want: string;
	try {
		want = asked ? `v${asked.replace(/^v/, "")}` : await latestTag(o.base);
	} catch (e) {
		die((e as Error).message);
	}
	const diff = compareVersions(want, VERSION);
	if (diff === 0 && !force) return console.log(ok(t(asked ? "update.already_that" : "update.already_latest", { version: VERSION })));
	if (diff < 0 && !asked) return console.log(ok(t("update.newer_than_latest", { version: VERSION, tag: want })));
	console.log(`bond ${VERSION} → ${want.slice(1)}`);
	if (check) return;

	const method = o.method ?? installMethod();
	if (method !== "npm") return console.log(manualCommand(method, want.slice(1)));
	if (isDryRun()) return console.log(dim(t("update.dry_run_npm", { pkg: PACKAGE, version: want.slice(1) })));
	try {
		installNpm(want.slice(1), o.script);
	} catch (e) {
		die((e as Error).message);
	}
	console.log(ok(t("update.ready")));
}

/**
 * Guarda en state.json la versión que el aviso de arranque no debe nombrar (la misma que su
 * opción 2), o la quita sin versión. No toca la red.
 */
async function skipVersion(version?: string): Promise<void> {
	const { loadState, saveState } = await import("./config.mts");
	const state = loadState();
	const previous = state.update?.skipped;
	if (version === undefined) {
		if (!previous) return console.log(ok(t("update.no_skipped")));
		const { skipped: _, ...rest } = state.update ?? {};
		state.update = rest;
		if (isDryRun()) return console.log(dim(t("update.dry_run_skip_reset", { version: previous.slice(1) })));
		saveState(state);
		return console.log(ok(t("update.skip_reset_done", { version: previous.slice(1) })));
	}
	if (!/^v?\d+\.\d+\.\d+$/.test(version)) die(t("update.err_skip_format", { version }));
	const tag = `v${version.replace(/^v/, "")}`;
	state.update = { ...state.update, skipped: tag };
	if (isDryRun()) return console.log(dim(t("update.dry_run_skip", { version: tag.slice(1), file: join(BOND_HOME, "state.json") })));
	saveState(state);
	console.log(ok(t("update.skip_set", { version: tag.slice(1) })));
	if (compareVersions(tag, VERSION) <= 0) console.log(dim(t("update.already_have", { version: VERSION })));
}

const DAY_MS = 24 * 3_600_000;

export interface OfferOptions {
	base?: string;
	now?: number;
	/** Tope de la consulta al registro de npm (ms). */
	timeoutMs?: number;
	/** ¿Se puede preguntar? Por defecto, si la entrada y la salida son una terminal. */
	interactive?: boolean;
	/** Lee la respuesta (por defecto, una línea de la terminal). */
	ask?: (question: string) => Promise<string>;
	method?: Method;
	/** El script de este bond (por defecto, process.argv[1]): se comprueba tras instalar. */
	script?: string;
}

/**
 * Qué pasó: off (desactivado), throttled (ya se miró hace menos de 24 h), offline, current,
 * skipped (versión omitida), informed (sin terminal), later (ni 1 ni 2 ni 3), skip, never,
 * manual (se dijo el comando), updated o failed.
 */
export type Offer = "off" | "throttled" | "offline" | "current" | "skipped" | "informed" | "later" | "skip" | "never" | "manual" | "updated" | "failed";

async function askLine(question: string): Promise<string> {
	const { createInterface } = await import("node:readline/promises");
	const rl = createInterface({ input: process.stdin, output: process.stdout });
	rl.on("SIGINT", () => process.exit(130));
	try {
		return await rl.question(question);
	} finally {
		rl.close();
	}
}

/**
 * Si hay versión nueva en npm, la ofrece. Como mucho una consulta cada 24 h (state.json) y de ~2 s: sin
 * red o sin respuesta a tiempo, el arranque sigue igual. Nunca actualiza sin que se diga «1».
 */
export async function offerUpdate(o: OfferOptions = {}): Promise<Offer> {
	if (process.env.BOND_NO_UPDATE === "1" || isDryRun()) return "off";
	const { loadState, saveState, setUpdateAuto, updateAuto } = await import("./config.mts");
	if (!updateAuto()) return "off";
	const state = loadState();
	const now = o.now ?? Date.now();
	const last = Date.parse(state.update?.checkedAt ?? "");
	if (now >= last && now - last < DAY_MS) return "throttled";

	let latest: string | undefined;
	try {
		latest = await latestTag(o.base ?? registry(), AbortSignal.timeout(o.timeoutMs ?? 2000));
	} catch {
		// Sin red, sin respuesta a tiempo o sin versión publicada: se vuelve a mirar mañana.
	}
	const record = { ...state.update, checkedAt: new Date(now).toISOString(), ...(latest && { latest }) };
	state.update = record;
	try {
		saveState(state);
	} catch {
		// Sin poder guardar, se mirará en el próximo arranque: no es motivo para no arrancar.
	}
	if (!latest) return "offline";
	if (compareVersions(latest, VERSION) <= 0) return "current";
	if (record.skipped === latest) return "skipped";

	const version = latest.slice(1);
	const interactive = o.interactive ?? (process.stdin.isTTY === true && process.stdout.isTTY === true);
	if (!interactive) {
		console.error(`${caution("bond")} ${t("update.offer_available", { latest: version, current: VERSION })}`);
		return "informed";
	}
	console.log(`\n${t("update.offer_prompt_header", { current: VERSION, latest: version })}`);
	console.log(t("update.offer_opt_1"));
	console.log(t("update.offer_opt_2", { version }));
	console.log(t("update.offer_opt_3"));
	const answer = (await (o.ask ?? askLine)(t("update.offer_ask"))).trim();
	if (answer === "2") {
		record.skipped = latest;
		saveState(state);
		console.log(dim(t("update.offer_skip_ack", { version })));
		return "skip";
	}
	if (answer === "3") {
		setUpdateAuto(false);
		console.log(dim(t("update.offer_never_ack")));
		return "never";
	}
	if (answer !== "1") return "later";

	const method = o.method ?? installMethod();
	if (method !== "npm") {
		console.log(manualCommand(method, version));
		return "manual";
	}
	try {
		installNpm(version, o.script);
		return "updated";
	} catch (e) {
		warn(t("update.warn_not_updated", { error: (e as Error).message, version: VERSION }));
		return "failed";
	}
}
