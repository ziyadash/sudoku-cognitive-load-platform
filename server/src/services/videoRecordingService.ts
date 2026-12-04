// videoRecordingService.ts - Saves video recording files.
// Delegates path resolution and I/O to mediaRecordingService.

import { saveMediaFile } from "./mediaRecordingService";

/**
 * Saves a webcam video recording file for the given session and task.
 * Delegates path resolution and disk I/O to {@link saveMediaFile}.
 *
 * @param sessionId  - The session identifier (e.g. "abc123")
 * @param taskNumber - The task number as a string (e.g. "1", "2")
 * @param buffer     - The raw file data to write
 * @param ext        - The file extension without a dot (e.g. "webm", "mp4")
 * @returns The absolute path where the file was written
 */
export function saveVideoFile(
  sessionId: string,
  taskNumber: string,
  buffer: Buffer,
  ext: string
): string {
  return saveMediaFile(sessionId, taskNumber, buffer, ext, "video");
}
