#!/bin/sh
set -eu

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "[entrypoint] Aplicando migraciones Prisma 8..."
  bunx prisma db migrate
fi

exec "$@"
