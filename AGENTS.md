# bond

Instrucciones del proyecto para todos los agentes de código que lo usan (vía bond).
Las personales de cada uno van en su configuración global; aquí, solo lo de este repo.

## Qué es

`bond` es una CLI para trabajar con varios agentes de código (pi, Claude Code, Codex, Copilot...)
en Herdr: `bond setup` configura la máquina, `bond init` prepara un repo y `bond` abre el puesto
de trabajo. Se distribuye solo por npm (`@bond-labs-hq/bond`, repo `bond-labs-hq/bond`), para
Linux, macOS y Windows; el orquestador (`npx -y @bond-labs-hq/bond-orchestrator@latest setup`)
lo instala junto a hc y Bond.

## Cómo se trabaja aquí

```bash
npm ci --ignore-scripts          # dependencias
bin/bond <comando>               # bond desde el código (Node >= 22.18)
npm run typecheck && bun test    # tipos y pruebas: lo mismo que CI
bun scripts/build.mts            # el paquete de npm en dist/npm/ para probar
```

El site de la documentación ya no vive aquí: está en
[bond-labs-hq/bond-docs](https://github.com/bond-labs-hq/bond-docs)
(https://bond-labs-hq.github.io/bond-docs/). En este repo solo quedan la memoria de decisiones
(`docs/decisions/`) y los planes históricos (`docs/plans/`).

- **Código**: TypeScript en `cli/` (`.mts`), sin paso de compilación para ejecutarlo. Pruebas en
  `test/` con `bun test`. CI las pasa en Linux, macOS y Windows: cuida las rutas (`/` en lo que
  se guarda), los `.cmd`/`.exe` y los symlinks en Windows.
- **Idioma**: mensajes de la CLI, comentarios, documentación, CHANGELOG y PRs en español.
  Commits en inglés. Las skills del catálogo, en inglés.
- **Cambios de comportamiento**: entrada en `## Sin publicar` del `CHANGELOG.md`; si cambia un
  comando, su ayuda y la referencia en el site de bond-docs (PR allí).
- **PRs**: contra `main`, se fusionan con rebase (historial lineal).
- **Catálogo** (`catalog/`): lo que `bond init` instala en un repo. Cada skill es una carpeta en
  `catalog/skills/` con su entrada en `catalog/catalog.toml` (`summary` y, si es opcional,
  `default = false`). Las adaptadas de fluzo-labs/common-skills conservan su `LICENSE`.
- **Release**: con la skill `release-bond`. Versión en `package.json` y `package-lock.json`
  (`npm version X.Y.Z --no-git-tag-version`), `## Sin publicar` pasa a `## X.Y.Z`, commit
  `Release X.Y.Z` y tag anotado `vX.Y.Z` ("bond X.Y.Z"). Empujar el tag publica: `release.yml`
  construye y prueba el paquete de npm, crea la release de GitHub con las notas (sin assets) y
  deja el paquete en el staging de npm (`npm stage publish --provenance`, sin 2FA): un
  mantenedor lo revisa y lo aprueba con 2FA (`npm stage approve <stage-id>` o la pestaña
  *Staged Packages* de npmjs.com; el stage-id figura en el resumen del job).

## Qué no hacer

- No editar ni commitear `cli/assets.gen.mts` ni `dist/`: los genera `scripts/build.mts`.
- No volver a añadir binarios, instaladores curl, Homebrew ni AUR: bond se instala solo con
  npm/npx (decisión `2026-12-04-bond-se-publica-como-bond-labs-hq-bond-y-solo-se-instala-con-npm-npx`).
- `.agents/skills/`, `.claude/`, `.pi/`, `.mcp.json` y el bloque de `CLAUDE.md` los genera
  `bond sync` desde `.bond/bond.toml`. Para cambiar una skill del catálogo, edita
  `catalog/skills/` y pasa `bond sync`.
- No publicar en npm a mano ni aprobar el staging sin que se pida.
- No empujar tags ni a `main` sin aprobación explícita.
