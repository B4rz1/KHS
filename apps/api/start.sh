#!/bin/sh
# Container start: check settings, apply migrations, add demo data (if DEMO_MODE is not false), start the server.
set -e
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL is not set."
  echo "On Railway: add a PostgreSQL database, then in this service's Variables add"
  echo "  DATABASE_URL = \${{Postgres.DATABASE_URL}}"
  exit 1
fi
for v in JWT_SECRET JWT_REFRESH_SECRET; do
  eval "val=\$$v"
  if [ -z "$val" ]; then echo "ERROR: $v is not set. Add it in this service's Variables (any long random string)."; exit 1; fi
done
npx prisma migrate deploy
node dist/prisma/seed.js
exec node dist/src/main.js
