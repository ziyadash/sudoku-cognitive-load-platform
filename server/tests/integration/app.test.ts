import request from "supertest";
import fs from "fs";
import os from "os";
import path from "path";

const SESSIONS_ROOT = path.join(os.tmpdir(), "jest-app-test-sessions");

jest.mock("../../src/config", () => {
  const os = require("os");
  const path = require("path");
  const root = path.join(os.tmpdir(), "jest-app-test-sessions");
  return {
    SESSIONS_ROOT: root,
    SURVEYS_ROOT: path.join(os.tmpdir(), "jest-app-test-surveys"),
    config: { SESSIONS_ROOT: root, DATA_DIR: root },
    default: { SESSIONS_ROOT: root, DATA_DIR: root },
    getSessionsRoot: () => root,
    getDefaultDataDir: () => root,
    writeDataDir: jest.fn(),
    clearDataDir: jest.fn(),
    getSurveyImportsDir: () => path.join(os.tmpdir(), "jest-integration-survey-imports"),
  };
});

jest.mock("bcrypt", () => ({ compare: jest.fn() }));

// Prevent real file I/O from recording routes
jest.mock("../../src/services/videoRecordingService", () => ({
  saveVideoFile: jest.fn().mockReturnValue("/fake/video.webm"),
}));
jest.mock("../../src/services/audioRecordingService", () => ({
  saveAudioFile: jest.fn().mockReturnValue("/fake/audio.webm"),
}));
jest.mock("../../src/services/screenRecordingService", () => ({
  saveScreenFile: jest.fn().mockReturnValue("/fake/screen.webm"),
}));
jest.mock("../../src/services/mouseTrackingService", () => ({
  saveMouseTrackingData: jest.fn().mockReturnValue("/fake/mouse.json"),
}));
jest.mock("../../src/services/stitchingService", () => ({
  checkAndStitch: jest.fn(),
}));
jest.mock("../../src/services/surveyIngestionService", () => ({
  ingestSurveys: jest.fn().mockReturnValue([]),
  getAllSurveys: jest.fn().mockReturnValue({}),
  getSurveysBySession: jest.fn().mockReturnValue({}),
}));

import app from "../../src/app";
const bcrypt = require("bcrypt");

beforeEach(() => {
  fs.rmSync(SESSIONS_ROOT, { recursive: true, force: true });
  jest.clearAllMocks();
});

afterAll(() => {
  fs.rmSync(SESSIONS_ROOT, { recursive: true, force: true });
});

// ── GET /health ───────────────────────────────────────────────────────────────

describe("GET /health", () => {
  it("returns { status: ok }", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

// ── POST /save-session ────────────────────────────────────────────────────────

describe("POST /save-session", () => {
  it("writes task JSON and index then returns session id", async () => {
    const res = await request(app)
      .post("/save-session")
      .send({ sessionId: "test-001", task1: { answer: 42 } });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok", session: "session_test-001" });

    const jsonPath = path.join(SESSIONS_ROOT, "session_test-001", "task1", "task1.json");
    expect(fs.existsSync(jsonPath)).toBe(true);

    const index = JSON.parse(
      fs.readFileSync(path.join(SESSIONS_ROOT, "session_test-001", "session_index.json"), "utf8")
    );
    expect(index.tasks).toContain("task1");
  });

  it("generates a timestamp id when sessionId is omitted", async () => {
    const res = await request(app)
      .post("/save-session")
      .send({ task1: { answer: 1 } });

    expect(res.status).toBe(200);
    expect(res.body.session).toMatch(/^session_/);
  });
});

// ── GET /sessions ─────────────────────────────────────────────────────────────

describe("GET /sessions", () => {
  it("returns empty array when sessions directory does not exist", async () => {
    const res = await request(app).get("/sessions");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ sessions: [] });
  });

  it("marks directories whose names don't match the expected pattern as invalid", async () => {
    fs.mkdirSync(path.join(SESSIONS_ROOT, "bad-name"), { recursive: true });
    const res = await request(app).get("/sessions");
    expect(res.body.sessions).toContainEqual(
      expect.objectContaining({ id: "bad-name", status: "invalid" })
    );
  });

  it("marks sessions missing session_index.json as corrupted", async () => {
    const name = "session_2024-01-01T00-00-00";
    fs.mkdirSync(path.join(SESSIONS_ROOT, name), { recursive: true });
    const res = await request(app).get("/sessions");
    expect(res.body.sessions).toContainEqual(
      expect.objectContaining({ id: name, status: "corrupted" })
    );
  });

  it("marks sessions with malformed index JSON as corrupted", async () => {
    const name = "session_2024-01-01T00-00-01";
    const dir = path.join(SESSIONS_ROOT, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "session_index.json"), "NOT JSON");
    const res = await request(app).get("/sessions");
    expect(res.body.sessions).toContainEqual(
      expect.objectContaining({ id: name, status: "corrupted" })
    );
  });

  it("marks sessions where index.tasks is not an array as corrupted", async () => {
    const name = "session_2024-01-01T00-00-02";
    const dir = path.join(SESSIONS_ROOT, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "session_index.json"),
      JSON.stringify({ savedAt: new Date().toISOString(), tasks: "not-an-array" })
    );
    const res = await request(app).get("/sessions");
    expect(res.body.sessions).toContainEqual(
      expect.objectContaining({ id: name, status: "corrupted" })
    );
  });

  it("marks sessions with fewer than 4 tasks as corrupted", async () => {
    const name = "session_2024-01-01T00-00-03";
    const dir = path.join(SESSIONS_ROOT, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "session_index.json"),
      JSON.stringify({ savedAt: new Date().toISOString(), tasks: ["task1", "task2"] })
    );
    const res = await request(app).get("/sessions");
    expect(res.body.sessions).toContainEqual(
      expect.objectContaining({ id: name, status: "corrupted" })
    );
  });

  it("marks sessions as corrupted when a task directory is missing", async () => {
    const name = "session_2024-01-01T00-00-04";
    const dir = path.join(SESSIONS_ROOT, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "session_index.json"),
      JSON.stringify({ savedAt: new Date().toISOString(), tasks: ["task1", "task2", "task3", "task4"] })
    );
    // task dirs intentionally not created — all modalities missing
    const res = await request(app).get("/sessions");
    expect(res.body.sessions).toContainEqual(
      expect.objectContaining({ id: name, status: "corrupted" })
    );
  });

  it("marks sessions as corrupted when a task is missing one or more recordings", async () => {
    const name = "session_2024-01-01T00-00-05";
    const dir = path.join(SESSIONS_ROOT, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "session_index.json"),
      JSON.stringify({ savedAt: new Date().toISOString(), tasks: ["task1", "task2", "task3", "task4"] })
    );
    for (const task of ["task1", "task2", "task3", "task4"]) {
      const taskDir = path.join(dir, task);
      fs.mkdirSync(taskDir, { recursive: true });
      fs.writeFileSync(path.join(taskDir, `${task}.json`), "{}");
      // only webcam present — audio, screen, mouse missing
      fs.writeFileSync(path.join(taskDir, "video.webm"), "data");
    }
    const res = await request(app).get("/sessions");
    expect(res.body.sessions).toContainEqual(
      expect.objectContaining({ id: name, status: "corrupted" })
    );
  });

  it("marks sessions as complete when all tasks have all four required recordings", async () => {
    const name = "session_2024-01-01T00-00-06";
    const dir = path.join(SESSIONS_ROOT, name);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "session_index.json"),
      JSON.stringify({ savedAt: new Date().toISOString(), tasks: ["task1", "task2", "task3", "task4"] })
    );
    for (const task of ["task1", "task2", "task3", "task4"]) {
      const taskDir = path.join(dir, task);
      fs.mkdirSync(taskDir, { recursive: true });
      fs.writeFileSync(path.join(taskDir, `${task}.json`), "{}");
      fs.writeFileSync(path.join(taskDir, "video.webm"), "data");
      fs.writeFileSync(path.join(taskDir, "audio.webm"), "data");
      fs.writeFileSync(path.join(taskDir, "screen.webm"), "data");
      fs.writeFileSync(path.join(taskDir, "mouse_events.json"), "[]");
    }
    const res = await request(app).get("/sessions");
    expect(res.body.sessions).toContainEqual(
      expect.objectContaining({ id: name, status: "complete" })
    );
  });
});

// ── DELETE /session/:sessionId ────────────────────────────────────────────────

describe("DELETE /session/:sessionId", () => {
  it("returns 400 when sessionId contains ..", async () => {
    const res = await request(app).delete("/session/..evil");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 200 with a 'nothing to delete' message when session does not exist", async () => {
    const res = await request(app).delete("/session/nonexistent");
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/nothing to delete/i);
  });

  it("deletes the session directory and returns ok", async () => {
    const sessionDir = path.join(SESSIONS_ROOT, "session_to-delete");
    fs.mkdirSync(sessionDir, { recursive: true });

    const res = await request(app).delete("/session/to-delete");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(fs.existsSync(sessionDir)).toBe(false);
  });
});

// ── POST /task-metrics ────────────────────────────────────────────────────────

describe("POST /task-metrics", () => {
  it("returns 400 when sessionId is missing", async () => {
    const res = await request(app).post("/task-metrics").send({ taskNumber: 1 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when taskNumber is missing", async () => {
    const res = await request(app).post("/task-metrics").send({ sessionId: "s1" });
    expect(res.status).toBe(400);
  });

  it("creates the metrics file and session index on first write", async () => {
    const res = await request(app)
      .post("/task-metrics")
      .send({ sessionId: "metrics-new", taskNumber: 1, score: 99 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const metricsPath = path.join(
      SESSIONS_ROOT, "session_metrics-new", "task1", "task1_metrics.json"
    );
    expect(fs.existsSync(metricsPath)).toBe(true);

    const index = JSON.parse(
      fs.readFileSync(
        path.join(SESSIONS_ROOT, "session_metrics-new", "session_index.json"),
        "utf8"
      )
    );
    expect(index.tasks).toContain("task1");
  });

  it("appends to an existing index without duplicating the task name", async () => {
    const sessionDir = path.join(SESSIONS_ROOT, "session_metrics-existing");
    fs.mkdirSync(sessionDir, { recursive: true });
    fs.writeFileSync(
      path.join(sessionDir, "session_index.json"),
      JSON.stringify({ savedAt: new Date().toISOString(), tasks: ["task1"] })
    );

    await request(app)
      .post("/task-metrics")
      .send({ sessionId: "metrics-existing", taskNumber: 2 });
    // send again to test deduplication
    await request(app)
      .post("/task-metrics")
      .send({ sessionId: "metrics-existing", taskNumber: 2 });

    const index = JSON.parse(
      fs.readFileSync(path.join(sessionDir, "session_index.json"), "utf8")
    );
    expect(index.tasks.filter((t: string) => t === "task2").length).toBe(1);
    expect(index.tasks).toContain("task1");
  });

  it("handles a corrupt existing session_index.json gracefully", async () => {
    const sessionDir = path.join(SESSIONS_ROOT, "session_metrics-corrupt");
    fs.mkdirSync(sessionDir, { recursive: true });
    fs.writeFileSync(path.join(sessionDir, "session_index.json"), "NOT JSON");

    const res = await request(app)
      .post("/task-metrics")
      .send({ sessionId: "metrics-corrupt", taskNumber: 1 });

    expect(res.status).toBe(200);
  });
});

// ── POST /login ───────────────────────────────────────────────────────────────

describe("POST /login", () => {
  beforeAll(() => {
    process.env.ADMIN_PASSWORD_HASH = "dummy-hash-for-tests";
  });

  afterAll(() => {
    delete process.env.ADMIN_PASSWORD_HASH;
  });

  it("returns 400 when the password field is absent", async () => {
    const res = await request(app).post("/login").send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 400 when the password is wrong", async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);
    const res = await request(app).post("/login").send({ password: "wrong" });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 200 when the password is correct", async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    const res = await request(app).post("/login").send({ password: "correct" });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("returns 500 when bcrypt throws", async () => {
    (bcrypt.compare as jest.Mock).mockRejectedValue(new Error("bcrypt crash"));
    const res = await request(app).post("/login").send({ password: "anything" });
    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
  });
});
