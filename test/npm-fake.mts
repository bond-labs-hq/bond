// Piezas compartidas por las pruebas de bond update: un registro de npm falso (solo dist-tags de
// @bond-labs-hq/bond) y un npm falso en el PATH con el bond que "instala".

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const DIST_TAGS = "/-/package/@bond-labs-hq/bond/dist-tags";

/** Registro falso: `latest()` da la versión publicada (sin v); `hits` cuenta las consultas. */
export function fakeRegistry(latest: () => string) {
	const r = {
		hits: 0,
		server: Bun.serve({
			port: 0,
			async fetch(req) {
				const path = new URL(req.url).pathname;
				if (path === `/hang${DIST_TAGS}`) await Bun.sleep(10_000);
				if (path === DIST_TAGS) {
					r.hits++;
					return Response.json({ latest: latest(), next: "99.0.0-beta.1" });
				}
				return new Response("not found", { status: 404 });
			},
		}),
	};
	return r;
}

/**
 * Un npm falso en `dir`/fake-bin: apunta cada llamada en npm.log y, con `i -g pkg@X`, pone
 * `installs` (por defecto, X) en la versión que da el bond falso (`script`, un .mjs que se
 * ejecuta con el mismo runtime). Con `fail`, npm falla como sin permisos en el prefijo global.
 */
export function fakeNpm(dir: string, { fail = false, installs = "" } = {}) {
	const bin = join(dir, "fake-bin");
	const version = join(dir, "bond-version");
	const npmLog = join(dir, "npm.log");
	const script = join(dir, "bond.mjs");
	mkdirSync(bin, { recursive: true });
	writeFileSync(version, "9.0.0\n");
	writeFileSync(script, `import { readFileSync } from "node:fs";\nconsole.log(readFileSync(${JSON.stringify(version)}, "utf8").trim());\n`);
	const install = fail
		? `echo "npm error code EACCES" >&2; exit 243`
		: `v="\${3##*@}"; echo "added 1 package"; echo ${installs || '"$v"'} > "${version}"`;
	writeFileSync(join(bin, "npm"), `#!/bin/sh\necho "npm $*" >> "${npmLog}"\n${install}\n`, { mode: 0o755 });
	return {
		env: { PATH: `${bin}:${process.env.PATH}` },
		script,
		log: () => (existsSync(npmLog) ? readFileSync(npmLog, "utf8") : ""),
		version: () => readFileSync(version, "utf8").trim(),
	};
}
