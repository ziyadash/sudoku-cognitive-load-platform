// videoRecordingRoutes.ts - Mounts the video upload endpoint.
//
// Uses multer with in-memory storage so the video blob arrives as
// req.file.buffer. The controller delegates to videoRecordingService
// which writes it to disk in the correct session/task subfolder.
// Memory storage is appropriate here because individual task recordings
// in a controlled lab setting are small enough (typically < 100 MB) to
// buffer safely.

import { Router } from "express";
import multer from "multer";
import { uploadVideoRecording } from "../controllers/videoRecordingController";

const router = Router();

// Store the upload in memory - service layer handles writing to disk.
const upload = multer({ storage: multer.memoryStorage() });

// POST /upload-video-recording
// Multipart fields: sessionId (string), taskNumber (string), video (file)
router.post("/", upload.single("video"), uploadVideoRecording);

export default router;
