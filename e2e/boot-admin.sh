#!/bin/bash
# E2E admin boot (Playwright webServer, foreground): builds the real
# admin panel against the E2E backend and serves it on port 3200.
set -eu
ADMIN_DIR="${E2E_ADMIN_DIR:-$HOME/workspace/project-migration/refined/ecommerce-platform/admin}"
cd "$ADMIN_DIR"
export NEXT_PUBLIC_API_URL="http://127.0.0.1:5975/api"
[ -d node_modules ] || npm ci --no-audit --no-fund
npm run build
exec npm run start -- --port 3200
