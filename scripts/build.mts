// Construye el paquete de npm de bond (@bond-labs-hq/bond) en dist/npm/: JavaScript para
// Node >= 22, en un solo fichero. Es la única forma en que se distribuye bond.
//
// Antes genera cli/assets.gen.mts con los ficheros que bond necesita en disco (catálogo, skills
// globales, Bond Extensions, scripts), que el paquete extrae en ~/.bond/runtime/<versión>/.
//
// Uso: bun scripts/build.mts

import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dir, "..");

// Lo que va dentro: rutas relativas a la raíz del repo (carpetas completas o ficheros).
const ASSET_PATHS = [
	"package.json", // manifiesto del paquete de pi (Bond Extensions)
	"catalog",
	"global",
	"extensions",
	"lib",
	"prompts",
	"templates", // plantillas de bond catalog create
	"herdr/config.snippet.toml",
];

function walk(p: string): string[] {
	return statSync(p).isDirectory() ? readdirSync(p).flatMap((e) => walk(join(p, e))) : [p];
}

function generateAssets(): number {
	const assets: Record<string, { mode: number; b64: string }> = {};
	for (const rel of ASSET_PATHS) {
		for (const f of walk(join(ROOT, rel))) {
			assets[relative(ROOT, f).split("\\").join("/")] = { mode: statSync(f).mode & 0o777, b64: readFileSync(f).toString("base64") };
		}
	}
	const out = `// Generado por scripts/build.mts: no editar ni versionar.\nexport const ASSETS: Record<string, { mode: number; b64: string }> = ${JSON.stringify(assets)};\n`;
	writeFileSync(join(ROOT, "cli", "assets.gen.mts"), out);
	return Object.keys(assets).length;
}

async function run(cmd: string[]): Promise<void> {
	const p = Bun.spawn(cmd, { cwd: ROOT, stdout: "inherit", stderr: "inherit" });
	if ((await p.exited) !== 0) throw new Error(`falló: ${cmd.join(" ")}`);
}

const version = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
const dist = join(ROOT, "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

console.log(`bond ${version}: ${generateAssets()} ficheros incrustados`);

const npm = join(dist, "npm");
mkdirSync(join(npm, "bin"), { recursive: true });
await run(["bun", "build", "--target=node", "--format=esm", "cli/main.mts", "--outfile", join(npm, "bond.mjs")]);
writeFileSync(join(npm, "bin", "bond.mjs"), `#!/usr/bin/env node\nimport "../bond.mjs";\n`);
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
writeFileSync(
	join(npm, "package.json"),
	`${JSON.stringify(
		{
			name: "@bond-labs-hq/bond",
			version,
			description: pkg.description,
			license: pkg.license,
			type: "module",
			bin: { bond: "bin/bond.mjs" },
			engines: { node: ">=22.15.0" },
			repository: { type: "git", url: "https://github.com/bond-labs-hq/bond.git" },
			files: ["bond.mjs", "bin"],
		},
		null,
		2,
	)}\n`,
);
copyFileSync(join(ROOT, "README.md"), join(npm, "README.md"));
console.log(`  dist/npm  (${(statSync(join(npm, "bond.mjs")).size / 1048576).toFixed(1)} MB)`);
