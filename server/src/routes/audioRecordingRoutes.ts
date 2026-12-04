// audioRecordingRoutes.ts - Mounts the audio upload endpoint.
//
// Uses multer with in-memory storage so the audio blob arrives as
// req.file.buffer. The controller delegates to audioRecordingService
// which writes it to disk in the correct session/task subfolder.

import { Router } from "express";
import multer from "multer";
import { uploadAudioRecording } from "../controllers/audioRecordingController";

const router = Router();

// Store the upload in memory - service layer handles writing to disk.
const upload = multer({ storage: multer.memoryStorage() });

// POST /upload-audio-recording
// Multipart fields: sessionId (string), taskNumber (string), audio (file)
router.post("/", upload.single("audio"), uploadAudioRecording);

export default router;
