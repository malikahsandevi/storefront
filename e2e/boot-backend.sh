#!/bin/bash
# E2E backend boot (Playwright webServer, foreground):
#   private mongod replica set (port 27025) + seed + the real backend
#   on port 5975. Mirrors ~/workspace/phaseC-check/stack.sh but stays in
#   the foreground so Playwright owns the process lifecycle.
# Env overrides: E2E_BACKEND_DIR, MONGOD_BIN.
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
export E2E_BACKEND_DIR="${E2E_BACKEND_DIR:-$HOME/workspace/project-migration/refined/ecommerce-platform/backend}"
MONGO_PORT=27025
BE_PORT=5975
DBPATH="$HERE/.mongo"
mkdir -p "$DBPATH"

# Locate a mongod binary: explicit env, the dev machine's portable
# binary, or a one-time download (CI).
MONGOD="${MONGOD_BIN:-}"
if [ -z "$MONGOD" ] && [ -x "$HOME/workspace/project-migration/.localdb/mongod" ]; then
  MONGOD="$HOME/workspace/project-migration/.localdb/mongod"
fi
if [ -z "$MONGOD" ]; then
  mkdir -p "$HERE/.bin"
  if [ ! -x "$HERE/.bin/mongod" ]; then
    curl -fsSL "https://fastdl.mongodb.org/linux/mongodb-linux-x86_64-ubuntu2404-8.2.6.tgz" -o "$HERE/.bin/mongo.tgz"
    tar -xzf "$HERE/.bin/mongo.tgz" -C "$HERE/.bin" --strip-components=2 mongodb-linux-x86_64-ubuntu2404-8.2.6/bin/mongod
  fi
  MONGOD="$HERE/.bin/mongod"
fi

if ! (exec 3<>"/dev/tcp/127.0.0.1/$MONGO_PORT") 2>/dev/null; then
  "$MONGOD" --dbpath "$DBPATH" --port $MONGO_PORT --bind_ip 127.0.0.1 \
    --replSet rspe2e --fork --logpath "$HERE/mongod-e2e.log" >/dev/null
  sleep 2
  E2E_BACKEND_DIR="$E2E_BACKEND_DIR" node -e "
    const { MongoClient } = require(process.env.E2E_BACKEND_DIR + '/node_modules/mongodb');
    (async () => {
      const c = new MongoClient('mongodb://127.0.0.1:$MONGO_PORT/admin?directConnection=true');
      await c.connect();
      try { await c.db().admin().command({ replSetInitiate: { _id: 'rspe2e', members: [{ _id: 0, host: '127.0.0.1:$MONGO_PORT' }] } }); } catch (e) { if (!/already initialized/i.test(e.message)) throw e; }
      await c.close();
    })().catch(e => { console.error(e.message); process.exit(1); });
  "
  sleep 3
fi

export PC_MONGO_URI="mongodb://127.0.0.1:$MONGO_PORT/phasec-e2e?replicaSet=rspe2e"
export PC_IDS_FILE="$HERE/ids-e2e.json"
[ -d "$E2E_BACKEND_DIR/node_modules" ] || (cd "$E2E_BACKEND_DIR" && npm ci --no-audit --no-fund)
cd "$HERE" && node seed.mjs

cd "$E2E_BACKEND_DIR"
exec env MONGO_URI="$PC_MONGO_URI" PORT=$BE_PORT JWT_SECRET=e2e-local-test-secret NODE_ENV=production node server.js
