// mouseTrackingService.ts - Saves per-task mouse event logs.
//
// Events are stored as JSON (not binary media) in the same task subfolder
// as the other modalities.
//
// Session folder layout:
//   {DATA_DIR}/
//     session_{id}/
//       task{N}/
//         mouse_events.json   <- written by saveMouseEvents()

import fs from "fs";
import path from "path";
import { getSessionsRoot } from "../config";
import { MouseEvent } from "../models/Recording";

export type { MouseEvent };

/**
 * Writes an array of mouse events to `mouse_events.json` in the task subfolder.
 * Creates the directory tree if it does not already exist.
 *
 * Output path: `{DATA_DIR}/session_{sessionId}/task{taskNumber}/mouse_events.json`
 *
 * @param sessionId  - The session identifier (e.g. "abc123")
 * @param taskNumber - The task number as a string (e.g. "1", "2")
 * @param events     - The array of {@link MouseEvent} objects to persist
 * @returns The absolute path where the file was written
 * @throws If the directory cannot be created or the file cannot be written
 */
export function saveMouseEvents(
  sessionId: string,
  taskNumber: string,
  events: MouseEvent[]
): string {
  const taskDir = path.join(
    getSessionsRoot(),
    `session_${sessionId}`,
    `task${taskNumber}`
  );

  try {
    fs.mkdirSync(taskDir, { recursive: true });
    const filePath = path.join(taskDir, "mouse_events.json");
    fs.writeFileSync(filePath, JSON.stringify(events, null, 2));
    return filePath;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Cannot write mouse events to ${taskDir}: ${msg}`);
  }
}