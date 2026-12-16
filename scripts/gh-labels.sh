#!/usr/bin/env bash
# Crea o actualiza las etiquetas de issues de PetShop. Es idempotente: se puede correr varias veces.
# Uso: scripts/gh-labels.sh            (repo actual)
#      scripts/gh-labels.sh owner/repo
set -euo pipefail
repo_args=()
[[ $# -ge 1 ]] && repo_args=(--repo "$1")

label() { gh label create "$1" --color "$2" --description "$3" --force "${repo_args[@]}"; }

# Tipo
label "type:feature"   "1D76DB" "Historia de usuario / funcionalidad nueva"
label "type:bug"       "D73A4A" "Algo no funciona como debería"
label "type:tech-debt" "FBCA04" "Mejora interna sin cambio visible"
label "type:spike"     "C5DEF5" "Investigación con tiempo acotado"
label "type:security"  "B60205" "Hallazgo o mejora de seguridad"

# Estado (complementa las columnas del tablero)
label "status:needs-refinement" "EDEDED" "Falta información para pasar a Ready"
label "status:ready"            "0E8A16" "Cumple la Definition of Ready"
label "status:blocked"          "B60205" "Bloqueado por otro issue o factor externo"

# Componente
label "svc:server" "5319E7" "API en NestJS (server/)"
label "svc:client" "0052CC" "Frontend Next.js"
label "svc:db"     "006B75" "Base de datos y migraciones"
label "svc:arch"   "006B75" "Arquitectura y contratos de API"
label "svc:infra"  "006B75" "Infraestructura / CI"
label "svc:design" "D4C5F9" "Diseño UI/UX"
label "svc:docs"   "BFDADC" "Documentación"

# Tamaño
label "size:S" "C2E0C6" "Menos de medio día"
label "size:M" "FEF2C0" "Hasta 2 días, un componente"

# Prioridad
label "prio:alta"  "B60205" "Prioridad alta"
label "prio:media" "FBCA04" "Prioridad media"
label "prio:baja"  "C2E0C6" "Prioridad baja"

# Otros
label "security" "B60205" "Afecta datos, permisos, pagos o autenticación"

# Verificación
label "integrity:reviewed" "5319E7" "Alertas de integridad de tests revisadas y justificadas en el PR"

echo "Etiquetas listas."
