// screenRecordingController.ts - HTTP handler for per-task screen uploads.

import { Request, Response, NextFunction } from "express";
import { saveScreenFile } from "../services/screenRecordingService";
import { checkAndStitch } from "../services/stitchingService";
import { UploadRecordingBody } from "../models/Recording";

/**
 * @swagger
 * /upload-screen-recording:
 *   post:
 *     summary: Upload a per-task screen recording
 *     description: |
 *       Uploads a screen recording file for a given session and task.
 *       Accepts multipart/form-data containing sessionId, taskNumber, and the screen file.
 *       Supported output file extensions are webm and mp4.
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
 *               screen:
 *                 type: string
 *                 format: binary
 *             required:
 *               - sessionId
 *               - taskNumber
 *               - screen
 *     responses:
 *       200:
 *         description: Screen recording uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskMediaUploadResponse'
 *       400:
 *         description: Missing required fields or file
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
export function uploadScreenRecording(req: Request, res: Response, next: NextFunction): void {
  const { sessionId, taskNumber } = req.body as UploadRecordingBody;

  const file = req.file;

  if (!sessionId || !taskNumber || !file) {
    res.status(400).json({
      error: "Missing required fields: sessionId, taskNumber, and screen file are all required.",
    });
    return;
  }

  const ext = file.originalname.endsWith(".mp4") ? "mp4" : "webm";

  try {
    const filePath = saveScreenFile(sessionId, taskNumber, file.buffer, ext);
    checkAndStitch(sessionId, taskNumber);
    res.json({
      status: "ok",
      session: `session_${sessionId}`,
      task: `task${taskNumber}`,
      file: `screen.${ext}`,
      path: filePath,
    });
  } catch (err) {
    next(err);
  }
}
