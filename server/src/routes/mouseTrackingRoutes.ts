// mouseTrackingRoutes.ts - Mounts the mouse tracking upload endpoint.
// Uses express.json() (already on app) - no multer needed for JSON uploads.

import { Router } from "express";
import { uploadMouseTracking } from "../controllers/mouseTrackingController";

const router = Router();

// POST /upload-mouse-tracking
// JSON body: { sessionId, taskNumber, events: MouseEvent[] }
router.post("/", uploadMouseTracking);

export default router;
