# Sudoku Cognitive Load Study Platform

> **About this copy:** a snapshot of a team capstone project (UNSW, 2026 Term 1), built together with my teammates; it is not solely my work. Commit history is not included, and the study's survey links have been removed, so add your own under **Admin → Surveys**.

A web application for running facilitated Sudoku based cognitive load experiments. Participants solve puzzles while the system records screen, audio, video, mouse movement, and task performance metrics for later analysis. A facilitator dashboard lets researchers configure sessions, manage puzzles and surveys, and export collected data.

| Component | Technology                                             |
| --------- | ------------------------------------------------------ |
| Client    | React 19 + Vite                                        |
| Server    | Node.js + Express (TypeScript)                         |
| Storage   | Local filesystem (bind-mounted `./data/`)            |
| Packaging | Docker Compose (two containers:`client`, `server`) |

---

## Quick Start (Recommended - Docker)

### 1. Prerequisites

- **Docker Desktop** installed **and running** (check for the whale icon in your menu bar / system tray).
  - Windows: [download](https://www.docker.com/products/docker-desktop/) the installer. Requires Windows 10/11 64-bit with WSL 2 enabled (the installer walks you through this).
  - macOS: [download](https://www.docker.com/products/docker-desktop/) the Apple Silicon or Intel build matching your Mac, or `brew install --cask docker`.
  - Linux: install Docker Engine + Compose plugin via your distro's package manager, e.g. `sudo apt-get install docker.io docker-compose-plugin`. Add your user to the `docker` group (`sudo usermod -aG docker $USER`, then log out/in) so you don't need `sudo` for every command.
    You do **not** need Node.js, npm, FFmpeg, or any other tooling on your machine - everything is bundled inside the Docker image.

### 2. Create your `.env` file and set the admin password

Copy the template:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Run the bundled setup script - it prompts for a password and writes the hash into both `server/.env` and the root `.env` automatically:

```bash
cd server
npm install          # one-time, so the script has its dependencies
npm run setup_pwd    # interactive prompt: "Enter admin password:"
cd ..
```

> The hash (not the password) is what gets stored.

### 3. Build and run

```bash
docker compose up --build
```

First run takes 1–2 minutes while images build. You'll know it's ready when you see log lines like:

```
server-1  | Server running on http://localhost:3001
client-1  | ... start worker process ...
```

### 4. Open the app

| URL                                                           | Purpose                            |
| ------------------------------------------------------------- | ---------------------------------- |
| [http://localhost:5173](http://localhost:5173)                   | Participant / experiment interface |
| [http://localhost:3001/api-docs](http://localhost:3001/api-docs) | Swagger API reference              |

### 5. Stopping

Press `Ctrl+C` in the terminal running compose, then:

```bash
docker compose down
```

### Subsequent runs

```bash
docker compose up          # no rebuild needed
docker compose up --build  # after pulling new code
```

---

## Preparing a New Session (Facilitator Checklist)

Before running a participant:

1. Start the stack (`docker compose up`) and open [http://localhost:5173](http://localhost:5173)
2. Log in with the password whose hash you placed in `.env`
3. In the **Setup** tab, configure the session (puzzles, duration, break screens)
4. In the **Surveys** tab, load or review the survey questions
5. In the **Storage** tab, confirm where you want to store your data
6. Start the experiment
7. After the session, return to the admin dashboard's **Surveys** tab to download recordings and metrics

### Accessing recordings

When running via Docker, all session recordings (audio, video, screen capture, mouse-tracking JSON) are written to the `data/` folder next to `docker-compose.yml` on your host machine - no extra steps needed. The folder structure is:

```
data/
└── sessions/
    └── <session-id>/
        ├── participant_1/
        │   ├── audio.webm
        │   ├── video.webm
        │   ├── screen.webm
        │   └── mouse.json
        └── participant_2/
            └── ...
```

If you want recordings to land somewhere else on your machine, edit the volume binding in `docker-compose.yml` - change the left-hand side of `./data:/app/data` to any absolute or relative host path.

If not using Docker, sessions are by default saved to `server/sessions`. But this can be configured to a different location using the directory picker in the **Storage** tab.

---

## Configuring Survey Links

The app uses Microsoft Forms surveys that are pre-filled with the session ID and participant ID for each run. There are two types of links you may need to work with: **owner links** (for downloading responses) and **prefill URLs** (for configuring which forms participants see).

### Owner Links

Owner links let you open each form in Microsoft Forms to manage it and download responses. The app ships with built-in defaults for all six forms, but you can override any of them without touching source code.

To change an owner link: go to **Admin → Surveys → Microsoft Forms - Owner Links**, paste the new URL into the relevant field, and click **Save Owner Links**. Leave a field blank to keep the built-in default. Overrides are persisted in `server/config.json`.

To change the defaults at the source-code level (e.g. if you've duplicated the forms for a new study), update the `defaultUrl` values in the `OWNER_LINK_FIELDS` array in [client/src/pages/admin/SurveysTab.jsx](client/src/pages/admin/SurveysTab.jsx).

| Form                          | Purpose                           |
| ----------------------------- | --------------------------------- |
| Pre-Experiment Questionnaire  | Baseline measures before any task |
| Task 1–4 Questionnaires      | Per-task cognitive load ratings   |
| Post-Experiment Questionnaire | Debrief and overall impressions   |

To download responses: open the owner link for a form, click **Responses → Download as Excel**, and save the file. Then use the **Import from Downloads** button in the Surveys tab to ingest responses into the local data store.

### Prefill URLs

By default the app uses a built-in set of Microsoft Forms URLs. If you want to point a survey slot at a different form (e.g. a customised copy of the questionnaire), paste the new URL into **Surveys → Survey URLs** in the admin dashboard.

The system automatically detects which query parameters carry the session ID and participant ID from the URL you paste - you do not need to edit the URL manually. Paste the form URL with any real example values in the session and participant fields (e.g. `&sessionParam=abc&participantParam=123`), and the app will replace those values with `{sessionId}` / `{participantId}` tokens at runtime, substituting the real values for each participant when the survey screen loads.

Leave a field blank to keep using the built-in default for that survey point.

---

## Troubleshooting

| Symptom                                           | Likely cause                                                       | Fix                                                                                                                                                                |
| ------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `docker compose` command not found              | Old Docker CLI (v1)                                                | Use `docker-compose up --build` (with hyphen)                                                                                                                    |
| Port 5173 already in use                          | Another process is bound to that port                              | Stop the other process,**or** edit `docker-compose.yml` and change `"5173:80"` to another host port (e.g. `"8080:80"`), then open the app on that port |
| Port 3001 already in use                          | A local Node server is still running                               | Stop it; or change the host-side port in `docker-compose.yml`                                                                                                    |
| Server container exits immediately                | Missing / malformed `ADMIN_PASSWORD_HASH`                        | Re-run the bcrypt hash command and paste the**full** hash into `.env`                                                                                      |
| Admin login fails                                 | Hash doesn't match the password you're typing                      | Regenerate the hash and restart:`docker compose up --build`                                                                                                      |
| Blank white page                                  | A client-side JS error                                             | Open browser DevTools → Console; most often a wrong API URL or blocked camera/mic permission                                                                      |
| Recordings not saving                             | `./data/` not writable on host                                   | Check folder permissions; on Windows ensure Docker Desktop has file sharing enabled for your drive                                                                 |
| `[stitching] Failed to spawn ffmpeg ... ENOENT` | **Local dev only** - FFmpeg not installed or not on `PATH` | Install FFmpeg (see Local Development prerequisites) and restart the terminal, then re-run                                                                         |

Inspecting logs:

```bash
docker compose logs            # everything so far
docker compose logs -f         # follow in real time
docker compose logs server     # just the server
docker compose logs client     # just the client (nginx)
```

---

## Local Development (Without Docker)

Only needed if you intend to **modify the code**.

### Prerequisites

- Node.js **20+** and npm ([https://nodejs.org](https://nodejs.org))
- Git
- **FFmpeg** on your `PATH`. Required for stitching recorded media chunks.
  - macOS: `brew install ffmpeg`
  - Windows: `winget install ffmpeg` (or `choco install ffmpeg` if you use Chocolatey, or download a build from [https://ffmpeg.org/download.html](https://ffmpeg.org/download.html) and add the `bin/` folder to your `PATH`)
  - Linux: `sudo apt-get install ffmpeg` / `sudo dnf install ffmpeg` / `sudo pacman -S ffmpeg`

### Install

```bash
npm install
```

This installs both workspaces (`client/` and `server/`).

### Configure

Create a `.env` file in `server/` and set the admin password using the bundled helper (recommended):

```bash
cd server
cp .env.example .env
npm run setup_pwd       # prompts for password, writes the bcrypt hash into server/.env
```

Optionally, set a custom sessions folder:

```bash
npm run setup_file_path # prompts for a path, writes DATA_DIR into server/.env
```

Or edit `server/.env` manually and set `ADMIN_PASSWORD_HASH` as shown in the Docker section above.

### Run

From the project root:

```bash
npm run dev     # starts client (port 5173) and server (port 3001) concurrently
```

### Tests & lint

```bash
npm run lint                             # client + server
npm test --workspace server              # Jest (integration + unit)
npm run test:coverage --workspace server # with coverage report
```

And setting up the surveys is the same as in the section 

---

## Testing

### Server

The server has both unit and integration tests, run with Jest (`npm test --workspace server`). Unit tests cover individual services (audio, video, screen, mouse-tracking, survey ingestion, stitching, error handling) in isolation with mocked dependencies. Integration tests use Supertest to exercise the full Express app against a temporary filesystem, covering every API route including authentication, session management, task-metrics ingestion, and recording upload endpoints.

### Client

Client-side tests cover the two pure-function utility modules using Vitest (`npm test --workspace client`):

- **`sudokuUtils.js`** - grid construction, cloning, cell mutation, solution matching, placement validation, the backtracking solver, and unique-solution detection (puzzles with multiple valid solutions are rejected).
- **`taskMetrics.js`** - percentile calculation, latency summarisation, accuracy counting, and full metrics object assembly.

Browser-dependent code (React components, custom hooks for camera/microphone/screen capture, mouse-tracking) is not covered by automated tests. These modules rely on browser APIs (`MediaRecorder`, `getUserMedia`, `getDisplayMedia`, canvas) that are unavailable in a Node.js/jsdom test environment and would require either a full browser test runner (e.g. Playwright) or extensive mocking that duplicates the implementation rather than testing real behaviour. Manual testing during development and end-to-end facilitated sessions serve as the verification path for this layer.

---

## Project Layout

```
.
├── docker-compose.yml          # orchestrates the two containers
├── .env.example / .env         # admin password hash + data dir (gitignored .env)
├── data/                       # recorded sessions (created on first run; gitignored)
├── client/                     # React + Vite frontend
│   ├── Dockerfile              # multi-stage: build → nginx
│   └── src/
│       ├── pages/              # TaskPage, AdminPage, ExperimentPage, screens/
│       ├── pages/admin/        # dashboard tabs (Setup, Sessions, Surveys, Storage, GameSettings)
│       ├── hooks/              # useAudioRecorder, useVideoRecorder, useScreenRecorder, useMouseTracker
│       ├── metrics/            # task-performance metrics capture
│       └── components/         # SudokuGrid, NumberPanel, etc.
└── server/                     # Express + TypeScript backend
    ├── Dockerfile              # multi-stage: tsc build → node runtime
    ├── src/
    │   ├── app.ts              # Express app + routes wiring
    │   ├── routes/             # audio, video, screen, mouse, survey, item
    │   ├── controllers/        # request handlers
    │   └── services/           # ingestion, stitching, storage
    └── tests/                  # Jest unit + integration tests
```

Deeper architecture notes live in [`dockerisation_architecture.md`](dockerisation_architecture.md). Debugging tips in VS Code are in [`DEBUG_GUIDE.md`](DEBUG_GUIDE.md).

---

## Data Handling

- All session artefacts (audio, video, screen, mouse-tracking JSON, survey responses, task metrics) are written under chosen folder.
- The folder is bind-mounted into the server container, so files are directly visible on the host, no `docker cp` needed.
- To move data to another machine, copy the user provided directory.
- `.env` is in `.gitignore`, it will never be committed.
