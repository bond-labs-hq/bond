/**
 * Textos de la consola de bond del área comando update.
 *
 * Las claves se tipan contra `es`: si añades una clave aquí y no su traducción en `en`,
 * `npm run typecheck` falla. Este fichero lo mantiene una sola rama del equipo del i18n:
 * no lo edites desde dos ramas a la vez.
 */

export const es = {
	"update.help": `Uso: bond update [opciones]

Pone bond al día con la última versión publicada en npm (@bond-labs-hq/bond). Si lo
instalaste con npm (npm i -g), corre npm i -g @bond-labs-hq/bond@X.Y.Z a la vista; con npx
o desde el código te dice el comando. La versión nueva quita los ficheros de las anteriores
(~/.bond/runtime) tras reenlazar lo que los usaba.

  --check              Solo dice si hay una versión nueva
  --version <vX.Y.Z>   Instala esa versión (también para volver a una anterior)
  --force              Reinstala aunque ya tengas esa versión
  --dry-run            Dice qué haría sin instalar nada
  --skip <vX.Y.Z>      No avisar de esa versión al arrancar (hasta que salga otra)
  --skip-reset         Vuelve a avisar de la versión omitida

Al abrir el puesto de trabajo (bond, bond dev, bond team), bond mira una vez al día si hay
versión nueva en npm (como mucho ~2 s; sin red, sigue sin más) y pregunta: 1) actualizar
ahora, 2) omitir esa versión hasta que salga otra, 3) no volver a preguntar ([update] auto =
false en ~/.bond/config.toml). Con «1» corre npm a la vista; si npm falla, sigues con la
versión que tenías. Sin terminal solo avisa. BOND_NO_UPDATE=1 lo desactiva.`,
	"update.err_not_found": "no encuentro la última versión de {pkg} en {base} (HTTP {status})",
	"update.manual_npx": "Con npx: npx -y {pkg}@{version} (o instálalo: npm i -g {pkg})",
	"update.err_npm_failed": "falló {cmd}{detail}",
	"update.err_npm_stale": "npm instaló la {version}, pero este bond ({script}) da {got}: npm puede estar usando otro prefijo global (npm prefix -g)",
	"update.installed_npm": "bond {version} instalado con npm",
	"update.dry_run_npm": "  [dry-run] ejecutaría npm i -g {pkg}@{version}",
	"update.manual_source": "Desde el código: git -C {dir} pull && npm ci --ignore-scripts",
	"update.nothing": "nada",
	"update.opt_version_val": "--version necesita un valor (p. ej. v1.0.2)",
	"update.opt_skip_val": "--skip necesita una versión (p. ej. v1.4.0)",
	"update.unknown_opt": "opción desconocida: {opt} (bond update --help)",
	"update.err_skip_conflict": "--skip y --skip-reset no van juntas",
	"update.err_skip_with_other": "{flag} no va con --check, --version ni --force",
	"update.already_that": "bond {version} ya es esa versión",
	"update.already_latest": "bond {version} ya es la última",
	"update.newer_than_latest": "bond {version} es más nuevo que la última versión publicada ({tag})",
	"update.ready": "listo",
	"update.no_skipped": "no había ninguna versión omitida",
	"update.dry_run_skip_reset": "  [dry-run] quitaría la omisión de la {version}",
	"update.skip_reset_done": "vuelvo a avisar de la {version}",
	"update.err_skip_format": "--skip espera una versión vX.Y.Z (no {version})",
	"update.dry_run_skip": "  [dry-run] omitiría la {version} en {file}",
	"update.skip_set": "no avisaré de la {version} al arrancar; sí de la siguiente (bond update --skip-reset lo quita)",
	"update.already_have": "  Ya tienes {version}: esa versión no se ofrecería de todos modos.",
	"update.offer_available": "{latest} disponible (tienes {current}): bond update",
	"update.offer_prompt_header": "Hay una versión nueva de bond: {current} → {latest}",
	"update.offer_opt_1": "  1) Actualizar ahora",
	"update.offer_opt_2": "  2) Omitir la {version} (avisaré de la siguiente)",
	"update.offer_opt_3": "  3) No volver a preguntar",
	"update.offer_ask": "Elige [Intro: ahora no]: ",
	"update.offer_skip_ack": "  No volveré a nombrar la {version}.",
	"update.offer_never_ack": "  No volveré a preguntar ([update] auto = false en ~/.bond/config.toml). bond update sigue a mano.",
	"update.warn_not_updated": "no he actualizado: {error}. Sigues con bond {version}.",
} as const;

export const en: Record<keyof typeof es, string> = {
	"update.help": `Usage: bond update [options]

Updates bond to the latest version published on npm (@bond-labs-hq/bond). If you
installed it with npm (npm i -g), it runs npm i -g @bond-labs-hq/bond@X.Y.Z in view; with
npx or from source it tells you the command. The new version removes files from previous
ones (~/.bond/runtime) after relinking whatever was using them.

  --check              Only check if there is a new version
  --version <vX.Y.Z>   Install that version (also to revert to a previous one)
  --force              Reinstall even if you already have that version
  --dry-run            Show what it would do without installing anything
  --skip <vX.Y.Z>      Do not notify about this version on startup (until another appears)
  --skip-reset         Resume notifying about the skipped version

When opening the workstation (bond, bond dev, bond team), bond checks once a day if
there is a new version on npm (at most ~2 s; without network, it simply continues) and
asks: 1) update now, 2) skip this version until another appears, 3) do not ask again
([update] auto = false in ~/.bond/config.toml). With "1" it runs npm in view; if npm
fails, you stay with the version you had. Without a terminal it only warns.
BOND_NO_UPDATE=1 disables it.`,
	"update.err_not_found": "cannot find the latest version of {pkg} at {base} (HTTP {status})",
	"update.manual_npx": "With npx: npx -y {pkg}@{version} (or install it: npm i -g {pkg})",
	"update.err_npm_failed": "failed: {cmd}{detail}",
	"update.err_npm_stale": "npm installed {version}, but this bond ({script}) gives {got}: npm may be using another global prefix (npm prefix -g)",
	"update.installed_npm": "bond {version} installed with npm",
	"update.dry_run_npm": "  [dry-run] would run npm i -g {pkg}@{version}",
	"update.manual_source": "From source: git -C {dir} pull && npm ci --ignore-scripts",
	"update.nothing": "nothing",
	"update.opt_version_val": "--version requires a value (e.g. v1.0.2)",
	"update.opt_skip_val": "--skip requires a version (e.g. v1.4.0)",
	"update.unknown_opt": "unknown option: {opt} (bond update --help)",
	"update.err_skip_conflict": "--skip and --skip-reset cannot be used together",
	"update.err_skip_with_other": "{flag} cannot be used with --check, --version or --force",
	"update.already_that": "bond {version} is already that version",
	"update.already_latest": "bond {version} is already the latest",
	"update.newer_than_latest": "bond {version} is newer than the latest published version ({tag})",
	"update.ready": "done",
	"update.no_skipped": "no version was skipped",
	"update.dry_run_skip_reset": "  [dry-run] would remove the skip for {version}",
	"update.skip_reset_done": "resuming notifications for {version}",
	"update.err_skip_format": "--skip expects a version vX.Y.Z (not {version})",
	"update.dry_run_skip": "  [dry-run] would skip {version} in {file}",
	"update.skip_set": "will not notify about {version} on startup; will notify about the next (bond update --skip-reset clears this)",
	"update.already_have": "  You already have {version}: that version would not be offered anyway.",
	"update.offer_available": "{latest} available (you have {current}): bond update",
	"update.offer_prompt_header": "There is a new version of bond: {current} → {latest}",
	"update.offer_opt_1": "  1) Update now",
	"update.offer_opt_2": "  2) Skip {version} (will notify on the next)",
	"update.offer_opt_3": "  3) Do not ask again",
	"update.offer_ask": "Choose [Enter: not now]: ",
	"update.offer_skip_ack": "  Will not mention {version} again.",
	"update.offer_never_ack": "  Will not ask again ([update] auto = false in ~/.bond/config.toml). bond update is still manual.",
	"update.warn_not_updated": "update failed: {error}. Remaining on bond {version}.",
};
