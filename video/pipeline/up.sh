#!/bin/bash
# Bring up the local KHS demo (Postgres + API serving the web build). Idempotent.
service postgresql status >/dev/null 2>&1 || service postgresql start >/dev/null
for i in $(seq 1 20); do su postgres -c "pg_isready -q" && break; sleep 0.5; done
if ! curl -s --noproxy '*' -m 2 http://127.0.0.1:3000/api/health >/dev/null; then
  cd "$(dirname "$0")/../../apps/api" && nohup node dist/src/main.js > /tmp/khs-api.log 2>&1 &
  echo $! > /tmp/khs-api.pid
  for i in $(seq 1 40); do curl -s --noproxy '*' -m 2 http://127.0.0.1:3000/api/health >/dev/null && break; sleep 0.5; done
fi
curl -s --noproxy '*' -m 2 http://127.0.0.1:3000/api/health; echo
