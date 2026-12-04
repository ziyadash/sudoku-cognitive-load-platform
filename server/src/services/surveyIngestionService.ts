// surveyIngestionService.ts - Reads MS Forms XLSX exports from ~/Downloads
// and stores them locally as JSON, keyed by session ID.
//
// Expected filenames in ~/Downloads (exactly as MS Forms exports them):
//   Pre-Experiment_Questionnaire.xlsx
//   Task_1_Questionnaire.xlsx
//   Task_2_Questionnaire.xlsx
//   Task_3_Questionnaire.xlsx
//   Task_4_Questionnaire.xlsx
//   Post-Experiment_Questionnaire.xlsx
//
// Output layout under SURVEYS_ROOT (server/surveys/ by default):
//   pre_experiment.json      - array of all pre-experiment responses
//   task_1.json        - array of all task 1 responses
//   task_2.json        - array of all task 2 responses
//   task_3.json        - array of all task 3 responses
//   task_4.json        - array of all task 4 responses
//   post_experiment.json     - array of all post-experiment responses
//
// Each response object preserves all columns from the spreadsheet.
// The "What is your session ID?" column is normalised to sessionId
// and "What is your assigned participant ID?" to participantId
// so the frontend can look them up easily.

import fs from "fs";
import path from "path";
import * as XLSX from "xlsx";
import { SURVEYS_ROOT, getSurveyImportsDir } from "../config";
import { IngestResult } from "../models/Survey";

export type { IngestResult };

// Maps each form's output key to the filename prefix as it appears in Downloads.
// MS Forms appends a version suffix like "(1-1)" or "(1-2)" before the extension,
// so we match by prefix rather than exact name and take the most recently modified
// file if multiple versions exist.
const FORM_FILES: { key: string; prefix: string }[] = [
  { key: "pre_experiment",  prefix: "Pre-Experiment Questionnaire" },
  { key: "task_1",   prefix: "Task 1 Questionnaire" },
  { key: "task_2",   prefix: "Task 2 Questionnaire" },
  { key: "task_3",   prefix: "Task 3 Questionnaire" },
  { key: "task_4",   prefix: "Task 4 Questionnaire" },
  { key: "post_experiment", prefix: "Post-Experiment Questionnaire" },
];

// Finds the most recently modified XLSX across all supplied dirs whose name starts with prefix.
function findLatestXlsx(dirs: string[], prefix: string): string | null {
  let best: { fullPath: string; mtime: number } | null = null;

  for (const dir of dirs) {
    let entries: import("fs").Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (!e.isFile() || !e.name.startsWith(prefix) || !e.name.endsWith(".xlsx")) { continue; }
      const fullPath = path.join(dir, e.name);
      const mtime = fs.statSync(fullPath).mtimeMs;
      if (!best || mtime > best.mtime) { best = { fullPath, mtime }; }
    }
  }

  return best?.fullPath ?? null;
}

// Normalise a raw row from the spreadsheet into a clean object.
// Finds the session ID and participant ID columns by partial header match
// so minor wording changes in the form don't break ingestion.
function normaliseRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row };

  for (const key of Object.keys(row)) {
    const lower = key.toLowerCase();
    if (lower.includes("session id")) {
      out.sessionId = String(row[key] ?? "").trim();
    }
    if (lower.includes("participant id")) {
      out.participantId = String(row[key] ?? "").trim();
    }
  }

  return out;
}

/**
 * Reads all 6 MS Forms XLSX exports from ~/Downloads, parses each into JSON,
 * and writes the results to SURVEYS_ROOT. Matches files by prefix to handle
 * the version suffixes MS Forms appends (e.g. "(1-2)"), always picking the
 * most recently modified file if multiple versions exist.
 *
 * Must be called before {@link getSurveysBySession} or {@link getAllSurveys}
 * — those functions read from the JSON files this produces.
 *
 * @returns An array of {@link IngestResult} objects, one per form, describing
 *          whether ingestion succeeded, how many rows were written, and any error.
 */
export function ingestSurveys(): IngestResult[] {
  const surveyImportsDir = getSurveyImportsDir();

  fs.mkdirSync(SURVEYS_ROOT, { recursive: true });
  fs.mkdirSync(surveyImportsDir, { recursive: true });

  return FORM_FILES.map(({ key, prefix }) => {
    const xlsxPath = findLatestXlsx([surveyImportsDir], prefix);

    if (!xlsxPath) {
      return { key, xlsxName: `${prefix}(...).xlsx`, status: "missing" as const, rowsIngested: 0 };
    }

    const xlsxName = path.basename(xlsxPath);

    try {
      const workbook = XLSX.readFile(xlsxPath);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
      const normalised = rows.map(normaliseRow);

      const outPath = path.join(SURVEYS_ROOT, `${key}.json`);
      fs.writeFileSync(outPath, JSON.stringify(normalised, null, 2));

      return { key, xlsxName, status: "ok" as const, rowsIngested: normalised.length };
    } catch (err) {
      return {
        key,
        xlsxName,
        status: "error" as const,
        rowsIngested: 0,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });
}

/**
 * Returns all survey responses for a specific session ID across every form type.
 * Reads from the JSON files produced by {@link ingestSurveys} — call that first.
 *
 * Filters each form's responses by matching the normalised `sessionId` field.
 * Forms whose JSON file does not exist are silently skipped.
 *
 * @param sessionId - The session ID to filter by (e.g. "abc123")
 * @returns An object keyed by form key (e.g. "pre_experiment", "task_1") where
 *          each value is the array of matching response rows.
 */
export function getSurveysBySession(sessionId: string): Record<string, unknown[]> {
  const result: Record<string, unknown[]> = {};

  for (const { key } of FORM_FILES) {
    const filePath = path.join(SURVEYS_ROOT, `${key}.json`);
    if (!fs.existsSync(filePath)) {continue;}

    try {
      const rows = JSON.parse(fs.readFileSync(filePath, "utf-8")) as Record<string, unknown>[];
      result[key] = rows.filter((r) => String(r.sessionId ?? "").trim() === sessionId.trim());
    } catch {
      result[key] = [];
    }
  }

  return result;
}

/**
 * Returns all survey responses across every form type, unfiltered.
 * Intended for the full survey dashboard view where all participants are shown.
 * Reads from the JSON files produced by {@link ingestSurveys} — call that first.
 *
 * Forms whose JSON file does not exist are returned as empty arrays rather
 * than being omitted, so the caller always gets a consistent set of keys.
 *
 * @returns An object keyed by form key (e.g. "pre_experiment", "task_1") where
 *          each value is the full array of response rows for that form.
 */
export function getAllSurveys(): Record<string, unknown[]> {
  const result: Record<string, unknown[]> = {};

  for (const { key } of FORM_FILES) {
    const filePath = path.join(SURVEYS_ROOT, `${key}.json`);
    if (!fs.existsSync(filePath)) {
      result[key] = [];
      continue;
    }

    try {
      result[key] = JSON.parse(fs.readFileSync(filePath, "utf-8")) as Record<string, unknown>[];
    } catch {
      result[key] = [];
    }
  }

  return result;
}
