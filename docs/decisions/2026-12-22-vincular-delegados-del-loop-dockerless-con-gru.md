---
id: "2026-12-22-vincular-delegados-del-loop-dockerless-con-gru"
title: "Vincular delegados del loop Dockerless con Gru"
status: "proposed"
date: "2026-12-22"
decided_by: "agent:codex"
accepted_by: ""
accepted_via: ""
supersedes: ""
superseded_by: ""
links:
  - "branch: feat/dockerless-loop"
  - "head: 009a7b6"
---


## Context

En una sesión compartida, hc inicia cada terminal con el entorno del core. Los agentes sin padre perdían el canal de preguntas y su vínculo con el ticket.

## Decision

Al delegar desde Gru con BOND_APP_LOOP_LAUNCHER, usar la dirección de Gru como padre y pasar el identificador de ejecución y la identidad del agente al lanzador privado. Conservar el arranque habitual fuera de este entorno.

## Rejected alternatives

Inferir la pertenencia por el directorio de trabajo confunde ejecuciones en la misma carpeta y no transmite el canal del loop.
