// surveyController.ts - HTTP handlers for survey ingestion and retrieval.

import { Request, Response } from "express";
import {
  ingestSurveys,
  getSurveysBySession,
  getAllSurveys,
} from "../services/surveyIngestionService";
import { getSurveyImportsDir } from "../config";

// POST /ingest-surveys
// Reads XLSX files from ~/Downloads and stores them as JSON locally.
export function ingestSurveysHandler(_req: Request, res: Response): void {
  const results = ingestSurveys();
  const anyOk = results.some((r) => r.status === "ok");

  res.json({ status: anyOk ? "ok" : "no_files", results, importDir: getSurveyImportsDir() });
}

// GET /surveys
// Returns all ingested survey data across all form types.
export function getAllSurveysHandler(_req: Request, res: Response): void {
  res.json(getAllSurveys());
}

// GET /surveys/:sessionId
// Returns all survey responses that match the given session ID.
export function getSurveysBySessionHandler(req: Request, res: Response): void {
  const sessionId = req.params.sessionId as string;

  if (!sessionId || sessionId.includes("..") || sessionId.includes("/")) {
    res.status(400).json({ error: "Invalid sessionId." });
    return;
  }

  res.json(getSurveysBySession(sessionId));
}
