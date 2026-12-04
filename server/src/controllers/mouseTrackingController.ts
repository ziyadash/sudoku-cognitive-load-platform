// mouseTrackingController.ts - HTTP handler for per-task mouse event uploads.

import { Request, Response, NextFunction } from "express";
import { saveMouseEvents, MouseEvent } from "../services/mouseTrackingService";

/**
 * @swagger
 * /upload-mouse-tracking:
 *   post:
 *     summary: Upload mouse tracking
 *     description: Upload mouse tracking
 *     tags:
 *       - Tracking
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UploadMouseTrackingRequest'
 *           examples:
 *             basic:
 *               value:
 *                 sessionId: 2026-04-16T12-00-00
 *                 taskNumber: "1"
 *                 events:
 *                   - type: move
 *                     x: 512
 *                     y: 340
 *                     t: 1713230000000
 *     responses:
 *       200:
 *         description: Upload OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *       400:
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
export function uploadMouseTracking(req: Request, res: Response, next: NextFunction): void {
  const { sessionId, taskNumber, events } = req.body as {
    sessionId?: string;
    taskNumber?: string;
    events?: MouseEvent[];
  };

  if (!sessionId || !taskNumber || !Array.isArray(events)) {
    res.status(400).json({
      error: "Missing required fields: sessionId, taskNumber, and events array are all required.",
    });
    return;
  }

  try {
    const filePath = saveMouseEvents(sessionId, taskNumber, events);
    res.json({
      status: "ok",
      session: `session_${sessionId}`,
      task: `task${taskNumber}`,
      events: events.length,
      path: filePath,
    });
  } catch (err) {
    next(err);
  }
}
