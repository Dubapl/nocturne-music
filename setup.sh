#!/usr/bin/env bash
# Nocturne — one-command local setup.
# Requires Node.js 20+, npm, and either Docker or a local PostgreSQL 14+.
set -euo pipefail

cd "$(dirname "$0")"

echo "▸ Nocturne setup"

if ! command -v node >/dev/null; then
  echo "✗ Node.js 20+ is required." >&2
  exit 1
fi
if ! command -v npm >/dev/null; then
  echo "✗ npm is required." >&2
  exit 1
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "▸ Created .env from .env.example"
fi

echo "▸ Installing dependencies"
npm install

DB_URL="$(grep -E '^DATABASE_URL=' .env | head -1 | cut -d= -f2- || true)"
if [ -n "${DB_URL:-}" ] && command -v psql >/dev/null; then
  if ! psql "$DB_URL" -c "select 1" >/dev/null 2>&1; then
    if command -v docker >/dev/null; then
      echo "▸ Starting PostgreSQL via docker compose"
      docker compose up -d db
      echo "▸ Waiting for PostgreSQL…"
      for _ in $(seq 1 30); do
        if psql "$DB_URL" -c "select 1" >/dev/null 2>&1; then break; fi
        sleep 1
      done
    else
      echo "! PostgreSQL is not reachable at DATABASE_URL and Docker is unavailable." >&2
      echo "  Start Postgres (docker compose up -d db) and re-run ./setup.sh" >&2
      exit 1
    fi
  fi
fi

echo "▸ Pushing the Drizzle schema (idempotent)"
npx drizzle-kit push --force || echo "! drizzle-kit push skipped — the app also bootstraps its schema/seeds on first request."

cat <<'MSG'

──────────────────────────────────────────────────────────────
Nocturne is ready.

  npm run dev        → http://localhost:3000
  npm run build && npm run start
  node scripts/seed.mjs   (optional: trigger seeding manually)

Demo account:  mira@nocturne.fm  /  latenight
The catalog seeds itself on the first request and renders real
audio on first play (no external media files required).
──────────────────────────────────────────────────────────────
MSG
