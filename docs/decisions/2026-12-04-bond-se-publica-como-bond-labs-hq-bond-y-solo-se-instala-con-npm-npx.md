---
id: "2026-12-04-bond-se-publica-como-bond-labs-hq-bond-y-solo-se-instala-con-npm-npx"
title: "bond se publica como @bond-labs-hq/bond y solo se instala con npm/npx"
status: "accepted"
date: "2026-12-04"
decided_by: "user"
accepted_by: "usuario, 2026-12-04: «@bond-labs-hq/bond (Recomendado)» y «Sí, solo npm/npx (Recomendado)» (bond-hub: 2026-12-04-todo-se-instala-con-npm-npx-sin-binarios-de-bond-instaladores-curl-homebrew-ni-aur)"
accepted_via: "user"
supersedes: "2026-11-04-el-nombre-npm-de-bond-es-jmanuelcorral-bond"
superseded_by: ""
links:
  - "branch: a3-npm-only"
  - "head: 968bd50"
---


## Context

bond se ha movido a la organizacion bond-labs-hq (github.com/bond-labs-hq/bond), junto al orquestador (@bond-labs-hq/bond-orchestrator) y la app de escritorio Bond. Hasta ahora bond se publicaba como @jmanuelcorral/bond y ademas se distribuia como binarios autocontenidos (bun build --compile) adjuntos a la release de GitHub, con instaladores curl (install.sh, install.ps1), una formula de Homebrew en jmanuelcorral/homebrew-tap y ficheros de AUR. bond update descargaba el binario o corria brew. Mantener cinco vias de instalacion cuesta en cada release (packaging, tap, brew.yml) y la entrada para los usuarios pasa a ser el orquestador: npx -y @bond-labs-hq/bond-orchestrator@latest setup instala bond, hc y Bond.

## Decision

El paquete npm de bond es @bond-labs-hq/bond (repo bond-labs-hq/bond) y npm/npx es la unica via de instalacion: npx -y @bond-labs-hq/bond-orchestrator@latest setup como camino principal, npm i -g @bond-labs-hq/bond (o npx -y @bond-labs-hq/bond) para bond solo. Se eliminan los binarios de la release, install.sh e install.ps1, Homebrew (packaging/homebrew, brew.yml) y AUR (packaging/aur, scripts/packaging.mts). release.yml compila solo el paquete de npm, crea la release de GitHub con las notas (sin assets) y deja el paquete en el staging de npm con provenance (trusted publishing con el scope @bond-labs-hq). bond update mira la ultima version en el registro de npm y actualiza con npm i -g @bond-labs-hq/bond@X.Y.Z; con npx o desde el codigo dice el comando.

## Rejected alternatives

Mantener @jmanuelcorral/bond: no casa con la organizacion ni con el resto de paquetes (@bond-labs-hq/bond-orchestrator). Mantener binarios, curl, Homebrew o AUR junto a npm: mas trabajo por release (packaging, tap, workflows) para vias que el orquestador ya cubre con npx, y bond necesita Node para pi de todos modos. Seguir mirando la ultima version en las releases de GitHub: con el staging de npm la release existe antes de que la version se apruebe en npm, asi que bond ofreceria una version aun no instalable.

## Consequences

Quien tenga el binario de install.sh, Homebrew o AUR deja de recibir versiones: su bond update antiguo no encuentra binarios en la release; tiene que pasar a npm (npm i -g @bond-labs-hq/bond). Quien tenga @jmanuelcorral/bond debe desinstalarlo antes (npm rm -g @jmanuelcorral/bond), porque ambos dan el comando bond. En npmjs.com hay que crear el scope @bond-labs-hq y su trusted publisher (repo bond-labs-hq/bond, workflow release.yml). El tap jmanuelcorral/homebrew-tap y el paquete de AUR quedan sin mantener; retirarlos es aparte.
