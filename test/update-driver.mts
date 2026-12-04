// Lanza `bond update` (update() de cli/update.mts) en un proceso propio para test/update.test.mts,
// con el método y el script fijados: desde el código, installMethod() siempre diría "source".
// Uso: bun test/update-driver.mts '<{"method","script","base"} en JSON>' [argumentos de update]

import { update } from "../cli/update.mts";
import { setDryRun } from "../cli/util.mts";

const [opts, ...args] = process.argv.slice(2);
setDryRun(args.includes("--dry-run"));
await update(args, JSON.parse(opts ?? "{}"));
