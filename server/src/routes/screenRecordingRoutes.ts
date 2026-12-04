// screenRecordingRoutes.ts - Mounts the screen recording upload endpoint.

import { Router } from "express";
import multer from "multer";
import { uploadScreenRecording } from "../controllers/screenRecordingController";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// POST /upload-screen-recording
// Multipart fields: sessionId (string), taskNumber (string), screen (file)
router.post("/", upload.single("screen"), uploadScreenRecording);

export default router;
