import request from "supertest";

jest.mock("../../src/services/surveyIngestionService", () => ({
  ingestSurveys: jest.fn(),
  getAllSurveys: jest.fn(),
  getSurveysBySession: jest.fn(),
}));

import app from "../../src/app";
import {
  ingestSurveys,
  getAllSurveys,
  getSurveysBySession,
} from "../../src/services/surveyIngestionService";

const mockIngest = ingestSurveys as jest.Mock;
const mockGetAll = getAllSurveys as jest.Mock;
const mockGetBySession = getSurveysBySession as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

// ── POST /surveys/ingest ──────────────────────────────────────────────────────

describe("POST /surveys/ingest", () => {
  it("returns status 'ok' when at least one form was ingested successfully", async () => {
    mockIngest.mockReturnValue([
      { key: "pre_experiment", status: "ok", rowsIngested: 5 },
      { key: "task_1", status: "missing", rowsIngested: 0 },
    ]);

    const res = await request(app).post("/surveys/ingest");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.results).toHaveLength(2);
  });

  it("returns status 'no_files' when every form result is missing or error", async () => {
    mockIngest.mockReturnValue([
      { key: "pre_experiment", status: "missing", rowsIngested: 0 },
      { key: "task_1", status: "missing", rowsIngested: 0 },
    ]);

    const res = await request(app).post("/surveys/ingest");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("no_files");
  });
});

// ── GET /surveys ──────────────────────────────────────────────────────────────

describe("GET /surveys", () => {
  it("returns all survey data from the service", async () => {
    const fakeData = {
      pre_experiment: [{ sessionId: "s1" }],
      task_1: [],
    };
    mockGetAll.mockReturnValue(fakeData);

    const res = await request(app).get("/surveys");
    expect(res.status).toBe(200);
    expect(res.body).toEqual(fakeData);
  });
});

// ── GET /surveys/:sessionId ───────────────────────────────────────────────────

describe("GET /surveys/:sessionId", () => {
  it("returns survey data for a valid sessionId", async () => {
    const fakeData = { pre_experiment: [{ sessionId: "abc", answer: "yes" }] };
    mockGetBySession.mockReturnValue(fakeData);

    const res = await request(app).get("/surveys/abc");
    expect(res.status).toBe(200);
    expect(res.body).toEqual(fakeData);
    expect(mockGetBySession).toHaveBeenCalledWith("abc");
  });

  it("returns 400 for a sessionId containing '..'", async () => {
    const res = await request(app).get("/surveys/..evil");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });
});
