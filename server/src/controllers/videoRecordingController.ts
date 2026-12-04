// videoRecordingController.ts - HTTP handler for per-task video uploads.
//
// Validates the incoming multipart request and delegates all file I/O to
// videoRecordingService. Keep this layer thin - no path logic here.

import { Request, Response, NextFunction } from "express";
import { saveVideoFile } from "../services/videoRecordingService";
import { checkAndStitch } from "../services/stitchingService";
import { UploadRecordingBody } from "../models/Recording";

/**
 * @swagger
 * /upload-video-recording:
 *   post:
 *     summary: Upload recording
 *     description: Upload a webcam recording
 *     tags:
 *       - Recordings
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               sessionId:
 *                 type: string
 *                 example: 2026-04-16T12-00-00
 *               taskNumber:
 *                 type: string
 *                 example: "1"
 *               video:
 *                 type: string
 *                 format: binary
 *             required:
 *               - sessionId
 *               - taskNumber
 *               - video
 *     responses:
 *       200:
 *         description: Upload OK
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskMediaUploadResponse'
 *       400:
 *         description: Missing fields or file
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
export function uploadVideoRecording(req: Request, res: Response, next: NextFunction): void {
  const { sessionId, taskNumber } = req.body as UploadRecordingBody;

  const file = req.file;

  if (!sessionId || !taskNumber || !file) {
    res.status(400).json({
      error: "Missing required fields: sessionId, taskNumber, and video file are all required.",
    });
    return;
  }

  // Preserve the extension the browser reported (webm or mp4).
  const ext = file.originalname.endsWith(".mp4") ? "mp4" : "webm";

  try {
    const filePath = saveVideoFile(sessionId, taskNumber, file.buffer, ext);
    checkAndStitch(sessionId, taskNumber);
    res.json({
      status: "ok",
      session: `session_${sessionId}`,
      task: `task${taskNumber}`,
      file: `video.${ext}`,
      path: filePath,
    });
  } catch (err) {
    next(err);
  }
}
