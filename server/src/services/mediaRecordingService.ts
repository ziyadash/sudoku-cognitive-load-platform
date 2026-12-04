// mediaRecordingService.ts - Shared file I/O logic for media recordings.
//
// Both videoRecordingService and audioRecordingService delegate here so the
// path layout and write logic live in exactly one place.
//
// Session folder layout:
//   {DATA_DIR}/
//     session_{id}/
//       task{N}/
//         {filename}.{ext}   <- written by saveMediaFile()

import fs from "fs";
import path from "path";
import { getSessionsRoot } from "../config";

/**
 * Writes a media buffer to disk under the session/task directory tree.
 * Creates the directory tree if it does not already exist.
 *
 * Output path: `{DATA_DIR}/session_{sessionId}/task{taskNumber}/{filename}.{ext}`
 *
 * @param sessionId  - The session identifier (e.g. "abc123")
 * @param taskNumber - The task number as a string (e.g. "1", "2")
 * @param buffer     - The raw file data to write
 * @param ext        - The file extension without a dot (e.g. "webm", "mp4")
 * @param filename   - The base filename without extension (e.g. "audio", "screen", "video")
 * @returns The absolute path where the file was written
 * @throws If the directory cannot be created or the file cannot be written
 */
export function saveMediaFile(
  sessionId: string,
  taskNumber: string,
  buffer: Buffer,
  ext: string,
  filename: string
): string {
  const taskDir = path.join(
    getSessionsRoot(),
    `session_${sessionId}`,
    `task${taskNumber}`
  );

  try {
    fs.mkdirSync(taskDir, { recursive: true });
    const filePath = path.join(taskDir, `${filename}.${ext}`);
    fs.writeFileSync(filePath, buffer);
    return filePath;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Cannot write recording to ${taskDir}: ${msg}`);
  }
}