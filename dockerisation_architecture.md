# Dockerisation Architecture

## Overview

The application is split into two containers orchestrated by Docker Compose:

| Container | Technology | Host Port |
|-----------|-----------|-----------|
| `server`  | Node.js (Express) | 3001 |
| `client`  | nginx (serving Vite build) | 80 |

Session data is persisted to a bind-mounted `./data` directory on the host, so recordings survive container restarts and can be copied off the machine.

---

## Container: `server`

**Build strategy:** multi-stage

1. **builder** — `node:20-slim`: installs all dependencies, compiles TypeScript → `dist/`
2. **runtime** — `node:20-slim`: installs production-only dependencies, copies compiled `dist/`

**Configuration:**

| Env var | Required | Default | Description |
|---------|----------|---------|-------------|
| `ADMIN_PASSWORD_HASH` | Yes | — | bcrypt hash of the admin password |
| `DATA_DIR` | No | `/app/data` | Where session files are stored inside the container |
| `PORT` | No | `3001` | Server listen port |

**Volumes:**

```
./data  →  /app/data   (bind mount — session persistence)
```

---

## Container: `client`

**Build strategy:** multi-stage

1. **builder** — `node:20-slim`: installs dependencies, runs `vite build` → `dist/`
2. **runtime** — `nginx:alpine`: serves the static `dist/` with client-side routing support

The React app makes API calls to `http://localhost:3001`. Because these fetch calls execute in the **user's browser** (not inside Docker), `localhost` resolves to the host machine. Port 3001 is exposed from the server container to the host, so all API calls work without any code changes.

> **Note for future remote deployment:** if the app is ever hosted on a server (not localhost), the hardcoded `http://localhost:3001` URLs in the client source would need to be replaced with a configurable `VITE_API_URL` environment variable. The source code is included in the handover for this purpose.

---

## docker-compose

```
docker-compose.yml
├── server (build: ./server)
│   ├── ports:  3001:3001
│   ├── env_file: .env
│   └── volumes: ./data:/app/data
└── client (build: ./client)
    └── ports:  80:80
```

Services share a Docker network. `client` declares `depends_on: server` so compose starts the server first.

---

## File Layout

```
project root/
├── docker-compose.yml
├── .env                    ← created by facilitator (gitignored)
├── .env.example            ← template committed to repo
├── data/                   ← session data, created on first run (gitignored)
├── client/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .dockerignore
└── server/
    ├── Dockerfile
    └── .dockerignore
```

---

## Setup Instructions

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running (you'll see the whale icon in your menu bar)

### First-time setup

```bash
# 1. Copy env template and fill in your admin password hash
cp .env.example .env

# Generate a bcrypt hash for your chosen password (run this anywhere Node is available):
node -e "const b = require('bcrypt'); b.hash('yourpassword', 10, (_, h) => console.log(h));"
# Paste the output into .env as ADMIN_PASSWORD_HASH=<the hash>

# 2. Build images and start containers (first run takes ~1-2 minutes to build)
docker compose up --build
```

You'll see interleaved logs from both services. When you see lines like:

```
server-1  | Server running on http://localhost:3001
client-1  | ... start worker process ...
```

both containers are ready.

### Subsequent runs

No rebuild needed unless you change source code:

```bash
docker compose up
```

If you've pulled new code and want to rebuild:

```bash
docker compose up --build
```

### Stopping

```bash
# Ctrl+C in the terminal running compose, then:
docker compose down
```

### Accessing the app

- Experiment interface: http://localhost
- Admin dashboard: http://localhost (navigate to admin section)
- API / Swagger docs: http://localhost:3001/api-docs

### Session data

All recorded sessions are written to `./data/` in the project root. To transfer data between machines, copy this directory.

---

## Testing That It Works

### 1. Confirm containers are running

In a separate terminal:

```bash
docker compose ps
```

You should see both `server` and `client` with status `running`:

```
NAME       STATUS          PORTS
client-1   Up              0.0.0.0:80->80/tcp
server-1   Up              0.0.0.0:3001->3001/tcp
```

### 2. Check the server is healthy

```bash
curl http://localhost:3001/sessions
```

Expected: a JSON response (empty array `[]` on a fresh install, or a list of sessions).

If curl isn't available, open http://localhost:3001/api-docs in a browser — the Swagger UI should load.

### 3. Check the client is served

Open http://localhost in a browser. The experiment interface should load.

### 4. Check logs if something looks wrong

```bash
# All logs
docker compose logs

# Server only
docker compose logs server

# Client only (nginx access/error logs)
docker compose logs client

# Follow logs in real time
docker compose logs -f
```

### Common issues

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| Port 80 already in use | Another process (e.g. Apache, another nginx) is on port 80 | Stop that process, or change `"80:80"` to `"8080:80"` in `docker-compose.yml` and access http://localhost:8080 |
| Port 3001 already in use | Local Node server still running | Stop it with `Ctrl+C` in its terminal |
| `docker compose` not found | Older Docker install using v1 CLI | Try `docker-compose up --build` (with a hyphen) |
| Server exits immediately | Missing or malformed `ADMIN_PASSWORD_HASH` in `.env` | Re-run the bcrypt hash command and paste the full hash |
| White screen in browser | JS error — open browser DevTools console | Check for fetch errors pointing to the wrong API URL |

---

## Design Decisions

**Why two containers instead of one?**
Separation of concerns: the server and client have independent build processes and lifecycles. This also makes it easy to replace nginx with a different static host later.

**Why a production Vite build instead of `vite dev`?**
The dev server is significantly heavier and intended for development. nginx serving a pre-built bundle is faster and more appropriate for handing off to a facilitator.

**Why a bind mount instead of a named volume for data?**
Bind mounts make the session files directly visible and portable on the host filesystem — the facilitator can open the `./data` folder in their file manager without any Docker knowledge.
