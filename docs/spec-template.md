# Spec: <SRV-xxx | ARQ-xxx | WEB-xxx> — <título corto>

## Objetivo
<Una o dos frases: qué problema resuelve y para quién (rol: cliente, invitado, administrador).>

## Criterios de aceptación
<!-- Cada uno debe poder verificarse con un test o un comando. -->
- [ ] C1: Dado <contexto>, cuando <acción>, entonces <resultado observable>.
- [ ] C2: ...
- [ ] Seguridad: <qué rol puede / no puede; qué pasa sin sesión o con un token inválido>.

## Fuera de alcance
- <lo que NO se toca en este issue>

## Diseño
- Componente afectado: <server | client | infra>
- Archivos a crear o modificar: <rutas>
- Patrón de referencia a seguir: <ruta a un archivo existente bien hecho>
- Pantalla de referencia: <docs/design/prototype/<pantalla>.html, si aplica>
- Contrato (si cambia una API): <método, ruta, request/response, códigos de error>
- Datos / migraciones: <o "ninguna">

## Tests a escribir primero
| Criterio | Tipo | Archivo::caso | Comando |
|---|---|---|---|
| C1 | unitario / e2e | `server/src/cart/cart.service.spec.ts` › "caso X" | `bun run test -- src/cart/cart.service.spec.ts -t "caso X"` |
| C2 | componente | `client/src/....test.tsx` | `bunx vitest run <archivo>` |

## Verificación (project-explorer)
1. <comando puntual 1>
2. <comando puntual 2>
3. CI del PR: `gh pr checks <n>`

## Riesgos / notas
- <compatibilidad, rendimiento, datos sensibles, pagos>
