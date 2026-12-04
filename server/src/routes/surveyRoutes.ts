// surveyRoutes.ts - Survey ingestion and retrieval endpoints.

import { Router } from "express";
import {
  ingestSurveysHandler,
  getAllSurveysHandler,
  getSurveysBySessionHandler,
} from "../controllers/surveyController";

const router = Router();

// POST /surveys/ingest - read XLSX files from ~/Downloads, store as JSON
router.post("/ingest", ingestSurveysHandler);

// GET /surveys - all ingested survey data
router.get("/", getAllSurveysHandler);

// GET /surveys/:sessionId - responses for a specific session
router.get("/:sessionId", getSurveysBySessionHandler);

export default router;
