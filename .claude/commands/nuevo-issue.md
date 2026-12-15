---
description: Redacta y crea un issue en el formato de PetShop, listo para /issue, a partir de una idea, un bug o una fila de deuda conocida
argument-hint: <idea en lenguaje natural | "bug: ...">
---
Crea un issue a partir de: $ARGUMENTS

Tu rol aquí es de arquitecto refinando backlog. El issue dice **qué**, **para quién** y **dónde** (a nivel de servicio), con criterios verificables. El diseño detallado va después, en la spec de `/issue`.

## 1. Entender el pedido
- Elige el **Tipo**: Feature, Bug, Tech-debt, Spike o Seguridad, y la capa: Backend, Frontend o Infra. Si dudas entre dos, pregúntame.

## 2. Usar el formato
El formato oficial está en `.github/ISSUE_TEMPLATE/issue.md`. Cópialo **sin cambiar encabezados, orden ni estilo** y complétalo así:

**Cabecera**
- En **Tipo**, **Prioridad** y **Tamaño** deja **un solo valor**, no la lista de opciones. Ejemplo: `**Tipo:** Feature — Backend`.
- **Área**: `server`, `client` o `arquitectura`, con las carpetas o módulos reales.
- **Prioridad**: agrega el motivo entre paréntesis si no es obvio.
- **Depende de**: `Ninguna`, o el ID y `#número`. Si la dependencia sigue abierta, escribe `Bloqueado por #nnn`.
- **Relacionada**: issues, decisiones o secciones de `docs/design/ui-ux-spec.md`. Si no hay, `Ninguna`.

**Historia de usuario, según el tipo**
| Tipo | Rol en "Como" |
|---|---|
| Feature / Bug | el rol real afectado (cliente, invitado, administrador de la tienda) |
| Seguridad | el rol afectado, o "responsable de seguridad del sistema" |
| Tech-debt | "equipo de desarrollo" |
| Spike | "equipo", con "Quiero saber <pregunta>" y "Para <decisión que desbloquea>". Agrega en **Contexto** una línea `**Timebox:** 2 h | medio día | 1 día`. |

**Alcance**
- Una viñeta por servicio o app, con cambios concretos a nivel de comportamiento o contrato, sin pseudocódigo.
- **Permiso**: nombra el rol o la policy real (cliente, admin). Si no aplica, `No aplica`.
- **Auditoría / Logs**: qué se registra y **qué nunca** (tokens, contraseñas, datos de pago). Si no aplica, `No aplica`.
- **Docs**: OpenAPI, `docs/…`, README. Si no aplica, `No aplica`.

**Criterios de aceptación**
- Formato **Dado / Cuando / Entonces**, cada uno verificable con un test o un comando.
- El criterio de 403/401 va **solo** si hay un endpoint o una vista protegida, y con el permiso y el endpoint reales.
- La línea `(Bug) Un test reproduce…` va **solo** en bugs, y sin el prefijo `(Bug)`.
- La última línea (tests, lint, typecheck) va siempre. Ajusta los checks al componente: lint, typecheck y Jest en el server; lint, typecheck y Vitest en el client.

**Preguntas abiertas**: solo si el issue queda en `status:needs-refinement`. Si no, **borra la sección**.

**Referencias**: solo clases, archivos y documentos que existan. Verifícalos.

## 3. Buscar contexto (sin inventar)
- Usa project-explorer para ubicar los endpoints, clases, permisos y documentos que ya existen. 
- No inventes nombres. Si algo todavía no existe, escribe "por definir en la spec".
- Revisa si hay duplicados: `gh issue list --state all --search "<2-4 palabras clave>" --limit 10`. Si alguno se parece, muéstramelo y pregunta si sigo.

## 4. Asignar el ID
- Mira la convención: `gh issue list --state all --limit 200 --json number,title --jq '.[].title'`.
- Usa el prefijo del área (`SRV-` server, `ARQ-` arquitectura, `WEB-` client) y el **siguiente número libre** de ese prefijo.
- Si el área no tiene un prefijo claro, o hay más de uno posible, **pregúntame**. No inventes prefijos.

## 5. Revisar la Definition of Ready
Revisa el borrador contra la "Definition of Ready" de `CLAUDE.md`.
- **El formato solo admite tamaño S o M.** Si el trabajo es más grande, propón dividirlo en 2–4 issues que se puedan entregar por separado, encadenados con **Depende de**.
- Si falta información que no puedes deducir, deja el issue en `status:needs-refinement` y completa **Preguntas abiertas**.

## 6. Mostrarme el borrador y DETENERTE
Muéstrame cada issue completo: título (`<ID>: <título en imperativo, ≤ 70 caracteres>`), etiquetas y cuerpo.
**DETENTE y espera mi aprobación.** No crees nada sin un "sí" explícito.

## 7. Crear
Etiquetas según la cabecera:
| Cabecera | Etiqueta |
|---|---|
| Tipo Feature / Bug / Tech-debt / Spike | `type:feature` / `type:bug` / `type:tech-debt` / `type:spike` |
| Tipo Seguridad | `type:security` + `security` |
| Área | `svc:*` correspondiente (`svc:server`, `svc:client`, `svc:arch`, `svc:infra`, `svc:db`, …) |
| Prioridad | `prio:alta` / `prio:media` / `prio:baja` |
| Tamaño | `size:S` / `size:M` |
| Estado | `status:ready` si cumple la DoR; `status:needs-refinement` si tiene preguntas abiertas; además `status:blocked` si dice `Bloqueado por` |

```bash
gh label list --limit 100 --json name --jq '.[].name'     # comprobar que las etiquetas existen
gh issue create --title "<ID>: <título>" --body-file /tmp/issue-<ID>.md --label "<l1>,<l2>,..."
```
- Si falta una etiqueta, **no la crees**: avísame que corra `scripts/gh-labels.sh`.
- Asigna el milestone del área: `Server`, `Arquitectura` o `Client`. No asignes personas salvo que te lo pida.
<!-- TODO: si usan GitHub Projects, descomentar y poner número y owner:
- Agrega el issue al tablero: `gh project item-add <N> --owner <OWNER> --url <url-del-issue>`
-->

## 8. Reporte
Por cada issue creado: URL, ID y estado. Si quedó Ready, el siguiente comando es `/issue <ID>`.
