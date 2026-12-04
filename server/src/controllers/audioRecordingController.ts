// audioRecordingController.ts - HTTP handler for per-task audio uploads.
//
// Validates the incoming multipart request and delegates all file I/O to
// audioRecordingService. Keep this layer thin - no path logic here.

import { Request, Response, NextFunction } from "express";
import { saveAudioFile } from "../services/audioRecordingService";
import { checkAndStitch } from "../services/stitchingService";
import { UploadRecordingBody } from "../models/Recording";

export function uploadAudioRecording(req: Request, res: Response, next: NextFunction): void {
  const { sessionId, taskNumber } = req.body as UploadRecordingBody;

  const file = req.file;

  if (!sessionId || !taskNumber || !file) {
    res.status(400).json({
      error: "Missing required fields: sessionId, taskNumber, and audio file are all required.",
    });
    return;
  }

  // Preserve the extension the browser reported (webm or ogg).
  const ext = file.originalname.endsWith(".ogg") ? "ogg" : "webm";

  try {
    const filePath = saveAudioFile(sessionId, taskNumber, file.buffer, ext);
    checkAndStitch(sessionId, taskNumber);
    res.json({
      status: "ok",
      session: `session_${sessionId}`,
      task: `task${taskNumber}`,
      file: `audio.${ext}`,
      path: filePath,
    });
  } catch (err) {
    next(err);
  }
}
