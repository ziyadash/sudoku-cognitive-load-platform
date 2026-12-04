import fs from "fs";
import os from "os";
import path from "path";

const SURVEYS_ROOT      = path.join(os.tmpdir(), "jest-survey-test");
const SURVEY_IMPORTS    = path.join(os.tmpdir(), "jest-survey-imports");

jest.mock("../../src/config", () => {
  const os   = require("os");
  const path = require("path");
  return {
    SURVEYS_ROOT:       path.join(os.tmpdir(), "jest-survey-test"),
    SESSIONS_ROOT:      path.join(os.tmpdir(), "jest-survey-sessions"),
    getSurveyImportsDir: () => path.join(os.tmpdir(), "jest-survey-imports"),
    config:  {},
    default: {},
  };
});

import {
  ingestSurveys,
  getSurveysBySession,
  getAllSurveys,
} from "../../src/services/surveyIngestionService";

// ── Helpers ───────────────────────────────────────────────────────────────────

function writeSurveyJson(key: string, rows: object[]) {
  fs.mkdirSync(SURVEYS_ROOT, { recursive: true });
  fs.writeFileSync(
    path.join(SURVEYS_ROOT, `${key}.json`),
    JSON.stringify(rows, null, 2)
  );
}

// ── ingestSurveys ─────────────────────────────────────────────────────────────

describe("ingestSurveys", () => {
  beforeEach(() => {
    fs.rmSync(SURVEYS_ROOT,   { recursive: true, force: true });
    fs.rmSync(SURVEY_IMPORTS, { recursive: true, force: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns status 'missing' for each form when the survey-imports dir cannot be read", () => {
    jest
      .spyOn(fs, "readdirSync")
      .mockImplementation((dirPath) => {
        if (String(dirPath) === SURVEY_IMPORTS) {
          throw new Error("ENOENT: no such file or directory");
        }
        return (jest.requireActual("fs") as typeof fs).readdirSync(dirPath as string) as any;
      });

    const results = ingestSurveys();
    expect(results.every((r) => r.status === "missing")).toBe(true);
    expect(results).toHaveLength(6);
  });

  it("returns status 'missing' when survey-imports dir is accessible but has no matching XLSX files", () => {
    jest
      .spyOn(fs, "readdirSync")
      .mockImplementation((dirPath) => {
        if (String(dirPath) === SURVEY_IMPORTS) {
          return [] as any;
        }
        return (jest.requireActual("fs") as typeof fs).readdirSync(dirPath as string) as any;
      });

    const results = ingestSurveys();
    expect(results.every((r) => r.status === "missing")).toBe(true);
  });

  it("returns status 'error' when the XLSX file exists but XLSX.readFile throws", () => {
    const fakeXlsx = path.join(os.tmpdir(), "Pre-Experiment Questionnaire.xlsx");
    fs.writeFileSync(fakeXlsx, "not-a-real-xlsx");

    jest
      .spyOn(fs, "readdirSync")
      .mockImplementation((dirPath, options?: any) => {
        if (String(dirPath) === SURVEY_IMPORTS) {
          return [
            { isFile: () => true, name: "Pre-Experiment Questionnaire.xlsx" },
          ] as any;
        }
        return (jest.requireActual("fs") as typeof fs).readdirSync(dirPath as string, options) as any;
      });

    jest.spyOn(fs, "statSync").mockReturnValue({ mtimeMs: Date.now() } as any);
    jest.spyOn(fs, "existsSync").mockImplementation((p) => {
      if (String(p) === path.join(SURVEY_IMPORTS, "Pre-Experiment Questionnaire.xlsx")) { return true; }
      return (jest.requireActual("fs") as typeof fs).existsSync(p as string);
    });

    const results = ingestSurveys();
    const preTask = results.find((r) => r.key === "pre_experiment");
    expect(preTask?.status).toBe("error");
    expect(preTask?.error).toBeDefined();

    fs.rmSync(fakeXlsx, { force: true });
  });
});

// ── getSurveysBySession ───────────────────────────────────────────────────────

describe("getSurveysBySession", () => {
  beforeEach(() => {
    fs.rmSync(SURVEYS_ROOT, { recursive: true, force: true });
  });

  it("omits keys for form files that do not exist yet", () => {
    writeSurveyJson("pre_experiment", [{ sessionId: "s1", answer: "yes" }]);
    const result = getSurveysBySession("s1");
    expect(result).toHaveProperty("pre_experiment");
    expect(result).not.toHaveProperty("task_1");
  });

  it("returns only rows matching the given sessionId", () => {
    writeSurveyJson("pre_experiment", [
      { sessionId: "s1", answer: "yes" },
      { sessionId: "s2", answer: "no" },
    ]);
    const result = getSurveysBySession("s1");
    expect(result.pre_experiment).toHaveLength(1);
    expect((result.pre_experiment[0] as any).sessionId).toBe("s1");
  });

  it("returns empty array for a key whose JSON file is corrupt", () => {
    fs.mkdirSync(SURVEYS_ROOT, { recursive: true });
    fs.writeFileSync(path.join(SURVEYS_ROOT, "pre_experiment.json"), "NOT JSON");
    const result = getSurveysBySession("s1");
    expect(result.pre_experiment).toEqual([]);
  });
});

// ── getAllSurveys ─────────────────────────────────────────────────────────────

describe("getAllSurveys", () => {
  beforeEach(() => {
    fs.rmSync(SURVEYS_ROOT, { recursive: true, force: true });
  });

  it("returns empty arrays for all keys when no files exist", () => {
    const result = getAllSurveys();
    expect(Object.keys(result)).toHaveLength(6);
    for (const rows of Object.values(result)) {
      expect(rows).toEqual([]);
    }
  });

  it("returns parsed rows for existing files", () => {
    writeSurveyJson("task_1", [{ sessionId: "s1", score: 5 }]);
    const result = getAllSurveys();
    expect(result.task_1).toHaveLength(1);
  });

  it("returns empty array for a key whose JSON file is corrupt", () => {
    fs.mkdirSync(SURVEYS_ROOT, { recursive: true });
    fs.writeFileSync(path.join(SURVEYS_ROOT, "post_experiment.json"), "NOT JSON");
    const result = getAllSurveys();
    expect(result.post_experiment).toEqual([]);
  });
});
