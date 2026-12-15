---
name: Issue
about: Feature, bug, deuda técnica, spike o seguridad (formato único de PetShop)
title: "PREFIJO-N: "
labels: ["status:needs-refinement"]
---

**Tipo:** Feature | Bug | Tech-debt | Spike | Seguridad — Backend / Frontend / Infra
**Área:** server | client | arquitectura (<carpetas o módulos afectados>)
**Prioridad:** Alta | Media | Baja (<motivo si no es obvio>)
**Tamaño:** S | M
**Depende de:** <ID (#nnn)> | Ninguna — si está abierta: `Bloqueado por #nnn`
**Relacionada:** <ID (#nnn)>, <doc o decisión, p. ej. docs/design/ui-ux-spec.md §3.4>

## Historia de Usuario / User Story
**Como** <rol>,
**Quiero** <capacidad>,
**Para** <beneficio>.

## Contexto
<Situación actual y problema, con referencias concretas al código o a los docs.
Si es un bug o un hallazgo: cómo se reproduce y por qué importa.>

## Objetivo
<Una o dos frases con el resultado esperado.>

## Alcance
- **<server | client | infra>:**
  - <cambio concreto>
- **Permiso:** rol o policy (cliente, admin) y qué datos puede ver, si aplica.
- **Auditoría / Logs:** <qué se registra y qué nunca>
- **Docs:** <contrato OpenAPI, docs/..., README>

## Fuera de alcance
- <lo que este issue NO hace>

## Criterios de aceptación
- [ ] **Dado** <estado inicial>, **cuando** <acción>, **entonces** <resultado verificable>.
- [ ] **Dado** un usuario sin el rol necesario, **cuando** llama a <endpoint/vista>, **entonces** responde 403 (y 401 sin sesión).
- [ ] (Bug) Un test reproduce el bug: falla antes del arreglo y pasa después.
- [ ] Tests nuevos que fallan antes y pasan después; `go test` / `go vet` (server) o lint / typecheck (client) en verde.

## Preguntas abiertas
- <solo si queda en `status:needs-refinement`>

Referencias: `<Clase>`, `<archivo>`, `<doc>`.
