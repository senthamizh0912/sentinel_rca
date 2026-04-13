# SentinelRCA

Real-time microservice monitoring and root cause analysis platform.

## Setup (5 commands)

```bash
git clone <repo> && cd sentinel-rca
npm install
cd client && npm install && npm run build && cd ..
cp .env.example .env
npm start
```

Open **http://localhost:4000**

> No Visual Studio, no Python, no build tools needed — `node-sqlite3-wasm` is pure JavaScript.

## Development mode

```bash
# Terminal 1 — server with auto-reload
npx nodemon server/index.js

# Terminal 2 — Vite dev server with HMR
cd client && npm run dev
```

Vite proxies `/api` and `/socket.io` to `localhost:4000` automatically.

## Features

- **Real-time monitoring** via Socket.io — dashboard updates live on every probe
- **Dynamic anomaly thresholds** — mean + 2×stddev over last 20 readings per service
- **6-rule RCA engine** — GATEWAY_FAILURE, SINGLE_SERVICE_FAILURE, DEPENDENCY_CASCADE, PERFORMANCE_DEGRADATION, PARTIAL_DEGRADATION, HEALTHY
- **Alert deduplication** — no spam; one alert per type per 5-minute window
- **Cascade analysis** — BFS over dependency DAG to find downstream victims
- **Full probe history** — paginated log viewer with anomaly highlighting
- **App management** — add any HTTP-based app with custom topology and probe intervals

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Tailwind CSS, Framer Motion, Recharts |
| Backend | Node.js + Express |
| Database | SQLite via `node-sqlite3-wasm` (pure JS — works on Windows/Mac/Linux) |
| Realtime | Socket.io |
| HTTP probes | Axios |

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `4000` | Server port |
| `DB_PATH` | `./sentinel.db` | SQLite database file path |
| `PROBE_TIMEOUT_MS` | `8000` | HTTP probe timeout |
| `MAX_LOG_RETENTION_DAYS` | `7` | Log retention period |
