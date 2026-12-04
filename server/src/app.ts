// app.ts - Express app setup, exported without calling listen().
// Keeping listen() out of this file lets supertest import the app in tests
// without binding to a port.

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import rateLimit from "express-rate-limit";
import videoRecordingRoutes from "./routes/videoRecordingRoutes";
import audioRecordingRoutes from "./routes/audioRecordingRoutes";
import screenRecordingRoutes from "./routes/screenRecordingRoutes";
import mouseTrackingRoutes from "./routes/mouseTrackingRoutes";
import surveyRoutes from "./routes/surveyRoutes";
import errorHandler from "./middlewares/errorHandler";
import { getSessionsRoot, writeDataDir, clearDataDir, getDefaultDataDir, readSurveyUrls, writeSurveyUrls, readOwnerLinks, writeOwnerLinks, getSurveyImportsDir } from "./config";
import { SurveyUrls, OwnerLinks } from "./models/Survey";
import { SaveSessionRequest, SessionIndex, TaskMetrics } from "./models/Session";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./swagger";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import { execSync } from "child_process";

dotenv.config();

// Rate limiter set for login screen
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
  },
});

// Builds a timestamp string using local time so session folder names match
// the researcher's clock rather than UTC.
function localTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
         `T${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

// Walk up the directory tree from startDir to find the nearest .git folder.
function findRepoRoot(startDir: string): string | null {
  let dir = startDir;
  while (true) {
    if (fs.existsSync(path.join(dir, ".git"))) {return dir;}
    const parent = path.dirname(dir);
    if (parent === dir) {return null;}
    dir = parent;
  }
}

// Returns true if git considers the given path ignored.
function isGitIgnored(targetPath: string, repoRoot: string): boolean {
  try {
    execSync(`git check-ignore -q ${JSON.stringify(targetPath)}`, {
      cwd: repoRoot,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

// Create the survey-imports drop folder on startup so it's visible to users immediately.
fs.mkdirSync(getSurveyImportsDir(), { recursive: true });

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Check server health
 *     tags:
 *       - Health
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessStatusResponse'
 */
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});



/**
 * @swagger
 * /save-session:
 *   post:
 *     summary: save data of session
 *     description: Save session information
 *     tags:
 *       - Sessions
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SaveSessionRequest'
 *           examples:
 *             basic:
 *               summary: Save session
 *               value:
 *                 sessionId: 2026-04-15T12-00-00
 *                 task1:
 *                   screen_recording: null
 *                   mouse_tracking: null
 *                   webcam: null
 *                   voice_recording: null
 *                 task2:
 *                   screen_recording: null
 *                   mouse_tracking: null
 *                   webcam: null
 *                   voice_recording: null
 *                 task3:
 *                   screen_recording: null
 *                   mouse_tracking: null
 *                   webcam: null
 *                   voice_recording: null
 *                 task4:
 *                   screen_recording: null
 *                   mouse_tracking: null
 *                   webcam: null
 *                   voice_recording: null
 *     responses:
 *       200:
 *         description: saved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SaveSessionResponse'
 */
app.post("/save-session", (req: Request, res: Response, next: NextFunction) => {
  // Pull sessionId and participantIds out separately - the remaining keys are task data.
  const { sessionId, participantIds, ...taskData } = req.body as SaveSessionRequest;

  // Use the provided session ID so recordings and metadata share one folder.
  // Fall back to generating a new timestamp if no ID was passed.
  const id = sessionId ?? localTimestamp();

  const sessionDir = path.join(getSessionsRoot(), `session_${id}`);

  try {
    // Write each task's metadata JSON into its own subfolder.
    // The subfolder is created here if it wasn't already made by /upload-recording.
    for (const [taskName, data] of Object.entries(taskData)) {
      const taskDir = path.join(sessionDir, taskName);
      fs.mkdirSync(taskDir, { recursive: true });
      fs.writeFileSync(
        path.join(taskDir, `${taskName}.json`),
        JSON.stringify(data, null, 2)
      );
    }

    // Top-level index summarising the session.
    const indexPath = path.join(sessionDir, "session_index.json");
    fs.writeFileSync(
      indexPath,
      JSON.stringify(
        {
          savedAt: new Date().toISOString(),
          participantIds: participantIds ?? [],
          tasks: Object.keys(taskData),
        },
        null,
        2
      )
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const httpErr = Object.assign(
      new Error(`Cannot write session data to ${getSessionsRoot()}: ${msg}. Check permissions in Admin → Storage.`),
      { status: 500 }
    );
    next(httpErr);
    return;
  }

  res.json({ status: "ok", session: `session_${id}` });
});

/**
 * @swagger
 * /sessions:
 *   get:
 *     summary: List sessions
 *     description: Get saved sessions
 *     tags:
 *       - Sessions
 *     responses:
 *       200:
 *         description: Session list
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SessionsListResponse'
 *             examples:
 *               basic:
 *                 value:
 *                   sessions:
 *                     - id: session_2026-04-16T12-00-00
 *                       status: complete
 *                       savedAt: 2026-04-16T02:05:31.000Z
 *                       tasks:
 *                         - name: task1
 *                           hasJson: true
 *                           hasMedia: true
 */
app.get("/sessions", (_req: Request, res: Response) => {
  if (!fs.existsSync(getSessionsRoot())) {
    res.json({ sessions: [] });
    return;
  }

  const SESSION_ID_RE = /^session_[\w-]+$/;

  const entries = fs.readdirSync(getSessionsRoot(), { withFileTypes: true });
  const RESERVED_DIRS = new Set(["survey-imports"]);

  const sessions = entries
    .filter((e) => e.isDirectory() && !RESERVED_DIRS.has(e.name))
    .map((e) => {
      const name = e.name;
      const sessionPath = path.join(getSessionsRoot(), name);

      if (!SESSION_ID_RE.test(name)) {
        return { id: name, status: "invalid", savedAt: null, tasks: [] };
      }

      const indexPath = path.join(sessionPath, "session_index.json");
      if (!fs.existsSync(indexPath)) {
        return { id: name, status: "corrupted", savedAt: null, tasks: [] };
      }

      let index: SessionIndex;
      try {
        index = JSON.parse(fs.readFileSync(indexPath, "utf-8")) as SessionIndex;
      } catch {
        return { id: name, status: "corrupted", savedAt: null, participantIds: [], tasks: [] };
      }

      if (!Array.isArray(index.tasks)) {
        return {
          id: name,
          status: "corrupted",
          savedAt: index.savedAt ?? null,
          participantIds: index.participantIds ?? [],
          tasks: [],
        };
      }

      if (index.tasks.length < 4) {
        return {
          id: name,
          status: "corrupted",
          savedAt: index.savedAt ?? null,
          participantIds: index.participantIds ?? [],
          tasks: [],
        };
      }

      const tasks = index.tasks.map((taskName) => {
        const taskDir = path.join(sessionPath, taskName);
        if (!fs.existsSync(taskDir)) {
          return { name: taskName, hasJson: false, hasWebcam: false, hasAudio: false, hasScreen: false, hasMouse: false };
        }
        const taskFiles = fs.readdirSync(taskDir);
        const hasJson   = taskFiles.some((f) => f.endsWith(".json"));
        const hasWebcam = taskFiles.some((f) => (f.startsWith("video"))  && (f.endsWith(".webm") || f.endsWith(".mp4")));
        const hasAudio  = taskFiles.some((f) => (f.startsWith("audio"))  && (f.endsWith(".webm") || f.endsWith(".ogg")));
        const hasScreen = taskFiles.some((f) => (f.startsWith("screen")) && (f.endsWith(".webm") || f.endsWith(".mp4")));
        const hasMouse  = taskFiles.includes("mouse_events.json");
        return { name: taskName, hasJson, hasWebcam, hasAudio, hasScreen, hasMouse };
      });

      const isCorrupted = tasks.some(
        (t) => !t.hasWebcam || !t.hasAudio || !t.hasScreen || !t.hasMouse
      );

      return {
        id: name,
        status: isCorrupted ? "corrupted" : "complete",
        savedAt: index.savedAt ?? null,
        participantIds: index.participantIds ?? [],
        tasks,
      };
    });

  res.json({ sessions });
});

/**
 * @swagger
 * /session/{sessionId}:
 *   delete:
 *     summary: Delete session
 *     description: Delete infomation for one session.
 *     tags:
 *       - Sessions
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         example: 2026-04-16T12-00-00
 *     responses:
 *       200:
 *         description: Deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/DeleteSessionResponse'
 *       400:
 *         description: invalid id
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

  app.delete("/session/:sessionId", (req: Request, res: Response, next: NextFunction) => {
  const { sessionId } = req.params;

  // Skips ID if it is a path
  if (!sessionId || sessionId.includes("..") || sessionId.includes("/")) {
    res.status(400).json({ error: "Invalid sessionId." });
    return;
  }

  const sessionDir = path.join(getSessionsRoot(), `session_${sessionId}`);

  if (!fs.existsSync(sessionDir)) {
    res.json({ status: "ok", message: "Session not found (nothing to delete)." });
    return;
  }

  try {
    fs.rmSync(sessionDir, { recursive: true, force: true });
  } catch (err) {
    next(err);
    return;
  }

  res.json({ status: "ok", message: `session_${sessionId} deleted.` });
});

// GET /session/:sessionId/metrics - return all task_metrics.json files for a session
app.get("/session/:sessionId/metrics", (req: Request, res: Response) => {
  const { sessionId } = req.params;

  if (!sessionId || sessionId.includes("..") || sessionId.includes("/")) {
    res.status(400).json({ error: "Invalid sessionId." });
    return;
  }

  const sessionDir = path.join(getSessionsRoot(), `session_${sessionId}`);
  if (!fs.existsSync(sessionDir)) {
    res.status(404).json({ error: "Session not found." });
    return;
  }

  const result: Record<string, unknown> = {};
  for (let i = 1; i <= 4; i++) {
    const metricsPath = path.join(sessionDir, `task${i}`, `task${i}_metrics.json`);
    if (fs.existsSync(metricsPath)) {
      try {
        result[`task${i}`] = JSON.parse(fs.readFileSync(metricsPath, "utf-8"));
      } catch {
        // skip malformed files
      }
    }
  }

  res.json(result);
});

/**
 * @swagger
 * /task-metrics:
 *   post:
 *     summary: Save task metrics
 *     description: Save metrics of one task.
 *     tags:
 *       - Tracking
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sessionId:
 *                 type: string
 *                 example: 2026-04-16T12-00-00
 *               taskNumber:
 *                 oneOf:
 *                   - type: string
 *                   - type: number
 *                 example: 1
 *             required:
 *               - sessionId
 *               - taskNumber
 *     responses:
 *       200:
 *         description: Saved
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskMetricsResponse'
 *       400:
 *         description: Missing sessionId or taskNumber
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Save failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
app.post("/task-metrics", (req: Request, res: Response, next: NextFunction) => {
  try {
    const metrics = req.body as TaskMetrics;

    const { sessionId, taskNumber } = metrics;

    if (!sessionId || taskNumber === undefined || taskNumber === null) {
      res.status(400).json({
        error: "Missing sessionId or taskNumber",
      });
      return;
    }

    // Save into the SAME session folder structure used everywhere else.
    const sessionDir = path.join(getSessionsRoot(), `session_${sessionId}`);
    const taskName = `task${taskNumber}`;
    const taskDir = path.join(sessionDir, taskName);

    fs.mkdirSync(taskDir, { recursive: true });

    const filePath = path.join(taskDir, `${taskName}_metrics.json`);
    fs.writeFileSync(filePath, JSON.stringify(metrics, null, 2), "utf8");

    // Keep session_index.json in sync so the session still shows up properly.
    const indexPath = path.join(sessionDir, "session_index.json");
    let existingTasks: string[] = [];

    if (fs.existsSync(indexPath)) {
      try {
        const existingIndex = JSON.parse(fs.readFileSync(indexPath, "utf8")) as SessionIndex;
        if (Array.isArray(existingIndex.tasks)) {
          existingTasks = existingIndex.tasks;
        }
      } catch {
        existingTasks = [];
      }
    }

    if (!existingTasks.includes(taskName)) {
      existingTasks.push(taskName);
    }

    fs.writeFileSync(
      indexPath,
      JSON.stringify(
        {
          savedAt: new Date().toISOString(),
          tasks: existingTasks,
        },
        null,
        2
      ),
      "utf8"
    );

    res.json({
      success: true,
      path: filePath,
    });
  } catch (err) {
    next(err);
  }
});

// POST /upload-video-recording - per-task video upload (multipart)
app.use("/upload-video-recording", videoRecordingRoutes);

// POST /upload-audio-recording - per-task audio upload (multipart)
app.use("/upload-audio-recording", audioRecordingRoutes);

/**
 * @swagger
 * /login:
 *   post:
 *     summary: Admin login
 *     description: Check password
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *           examples:
 *             basic:
 *               value:
 *                 password:123456
 *     responses:
 *       200:
 *         description: Login OK
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *             examples:
 *               success:
 *                 value:
 *                   success: true
 *       400:
 *         description: wrong password
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *             examples:
 *               missing:
 *                 value:
 *                   success: false
 *                   message: No password entere
 *               wrong:
 *                 value:
 *                   success: false
 *                   message: false password
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *             examples:
 *               error:
 *                 value:
 *                   success: false
 *                   message: Server error
 */
app.post("/login", loginLimiter, async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, message: "No password entered" });
    }

    const hash = process.env.ADMIN_PASSWORD_HASH;
    if (!hash) {
      return res.status(500).json({ success: false, message: "Server not configured" });
    }
    const match = await bcrypt.compare(password, hash);

    // Check whether supplied password's hash is the same as entered password's hash
    if (match) {
      return res.json({ success: true });
    } else {
      return res.status(400).json({ success: false, message: "Incorrect password entered" });
    }
  } catch {
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// POST /upload-screen-recording - per-task screen capture upload (multipart)
app.use("/upload-screen-recording", screenRecordingRoutes);

// POST /upload-mouse-tracking - per-task mouse event log (JSON)
app.use("/upload-mouse-tracking", mouseTrackingRoutes);

// Survey ingestion + retrieval
// POST /surveys/ingest  - read XLSX exports from ~/Downloads
// GET  /surveys         - all ingested data
// GET  /surveys/:id     - responses for one session
app.use("/surveys", surveyRoutes);

// GET /config/surveys - return stored survey prefill URLs (null if none saved yet)
app.get("/config/surveys", (_req: Request, res: Response) => {
  res.json({ surveyUrls: readSurveyUrls() });
});

// PUT /config/surveys - persist survey prefill URLs
app.put("/config/surveys", (req: Request, res: Response) => {
  const VALID_KEYS: (keyof SurveyUrls)[] = ["pre_survey", "survey_1", "survey_2", "survey_3", "survey_4", "post_survey"];
  const body = req.body as Record<string, unknown>;
  const urls: SurveyUrls = {};
  for (const key of VALID_KEYS) {
    const val = body[key];
    if (val !== undefined && val !== null && val !== "") {
      if (typeof val !== "string") {
        res.status(400).json({ error: `${key} must be a string` });
        return;
      }
      urls[key] = val.trim();
    }
  }
  writeSurveyUrls(urls);
  res.json({ status: "ok", surveyUrls: urls });
});

// GET /config/owner-links - return stored owner link overrides (null if none saved yet)
app.get("/config/owner-links", (_req: Request, res: Response) => {
  res.json({ ownerLinks: readOwnerLinks() });
});

// PUT /config/owner-links - persist owner link overrides
app.put("/config/owner-links", (req: Request, res: Response) => {
  const VALID_KEYS: (keyof OwnerLinks)[] = ["pre_experiment", "task_1", "task_2", "task_3", "task_4", "post_experiment"];
  const body = req.body as Record<string, unknown>;
  const links: OwnerLinks = {};
  for (const key of VALID_KEYS) {
    const val = body[key];
    if (val !== undefined && val !== null && val !== "") {
      if (typeof val !== "string") {
        res.status(400).json({ error: `${key} must be a string` });
        return;
      }
      links[key] = val.trim();
    }
  }
  writeOwnerLinks(links);
  res.json({ status: "ok", ownerLinks: links });
});

const IS_DOCKER = fs.existsSync("/.dockerenv");

// GET /config/data-dir - return the current and default sessions storage paths
app.get("/config/data-dir", (_req: Request, res: Response) => {
  res.json({ dataDir: getSessionsRoot(), defaultDataDir: getDefaultDataDir(), isDocker: IS_DOCKER });
});

// DELETE /config/data-dir - restore the default sessions storage path
app.delete("/config/data-dir", (_req: Request, res: Response) => {
  clearDataDir();
  res.json({ status: "ok", dataDir: getDefaultDataDir() });
});

// POST /config/data-dir - update the sessions storage path
app.post("/config/data-dir", (req: Request, res: Response) => {
  const { dataDir } = req.body as { dataDir?: string };
  if (!dataDir || typeof dataDir !== "string" || !dataDir.trim()) {
    res.status(400).json({ error: "dataDir is required." });
    return;
  }
  const resolved = path.resolve(dataDir.trim());
  if (!fs.existsSync(resolved)) {
    res.status(400).json({ error: `Directory does not exist: ${resolved}` });
    return;
  }
  if (!fs.statSync(resolved).isDirectory()) {
    res.status(400).json({ error: `Path is not a directory: ${resolved}` });
    return;
  }
  try {
    fs.accessSync(resolved, fs.constants.W_OK);
  } catch {
    res.status(400).json({ error: `Directory is not writable: ${resolved}. Check folder permissions.` });
    return;
  }
  const repoRoot = findRepoRoot(__dirname);
  if (repoRoot && resolved.startsWith(repoRoot + path.sep)) {
    if (!isGitIgnored(resolved, repoRoot)) {
      res.status(400).json({
        error:
          "That folder is inside the project repository and is not git-ignored. " +
          "Session data stored here could be pushed to the remote. " +
          "Please choose a folder outside the project, or add it to .gitignore first.",
      });
      return;
    }
  }
  writeDataDir(resolved);
  res.json({ status: "ok", dataDir: resolved });
});

// GET /config/browse?path=/some/dir - list subdirectories for the folder picker
app.get("/config/browse", (req: Request, res: Response) => {
  const raw = (req.query.path as string) || "/";
  const target = path.resolve(raw);

  if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
    res.status(400).json({ error: `Not a directory: ${target}` });
    return;
  }

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(target, { withFileTypes: true });
  } catch {
    res.status(403).json({ error: "Permission denied." });
    return;
  }

  const dirs = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => ({
      name: e.name,
      path: path.join(target, e.name),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const parent = target !== path.parse(target).root ? path.dirname(target) : null;

  res.json({ current: target, parent, dirs });
});

// Must be last - catches errors from all routes above.
app.use(errorHandler);

export default app;