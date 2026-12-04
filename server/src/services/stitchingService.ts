// stitchingService.ts - Post-process per-task recordings into a single combined video.
//
// After each task, screen.webm, video.webm (webcam), and audio.webm are uploaded
// separately. Once all three are present, FFmpeg is spawned in the background to
// produce combined.webm: screen on the left, webcam on the right, mic audio track.
//
// This is intentionally fire-and-forget — the experiment flow is never blocked.
// FFmpeg must be installed on the host machine.

import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { getSessionsRoot } from "../config";

const VIDEO_EXTS = ["webm", "mp4"];
const AUDIO_EXTS = ["webm", "ogg"];

function findFile(dir: string, baseName: string, exts: string[]): string | null {
  for (const ext of exts) {
    const p = path.join(dir, `${baseName}.${ext}`);
    if (fs.existsSync(p)) {return p;}
  }
  return null;
}

function stitch(taskDir: string, screenPath: string, webcamPath: string, audioPath: string): void {
  const outputPath = path.join(taskDir, "combined.mp4");

  // Scale both video inputs to the same height (720p), then place side by side.
  // Audio comes from the separate mic recording.
  const args = [
    "-y",
    "-i", screenPath,
    "-i", webcamPath,
    "-i", audioPath,
    "-filter_complex", "[0:v]scale=-2:720[s];[1:v]scale=-2:720[c];[s][c]hstack=inputs=2[v]",
    "-map", "[v]",
    "-map", "2:a",
    "-c:v", "libx264",
    "-c:a", "aac",
    "-crf", "23",
    outputPath,
  ];

  const ffmpeg = spawn("ffmpeg", args, { detached: true, stdio: "ignore" });
  ffmpeg.unref();

  ffmpeg.on("error", (err) => {
    // Only reachable if spawn itself fails (e.g. ffmpeg not installed).
    console.error(`[stitching] Failed to spawn ffmpeg for ${taskDir}:`, err.message);
  });
}

/**
 * Checks whether all three source recordings (screen, webcam, audio) are present
 * for a given session and task, and if so kicks off FFmpeg stitching in the background.
 *
 * This is fire-and-forget — it never blocks the experiment flow. Safe to call
 * after every individual file upload; it exits early if any source file is missing
 * or if combined.mp4 already exists.
 *
 * @param sessionId  - The session identifier (e.g. "abc123")
 * @param taskNumber - The task number as a string (e.g. "1", "2")
 */
export function checkAndStitch(sessionId: string, taskNumber: string): void {
  const taskDir = path.join(getSessionsRoot(), `session_${sessionId}`, `task${taskNumber}`);

  const screenPath = findFile(taskDir, "screen", VIDEO_EXTS);
  const webcamPath = findFile(taskDir, "video", VIDEO_EXTS);
  const audioPath = findFile(taskDir, "audio", AUDIO_EXTS);

  if (!screenPath || !webcamPath || !audioPath) {return;}

  const outputPath = path.join(taskDir, "combined.mp4");
  if (fs.existsSync(outputPath)) {return;} // already stitched

  console.log(`[stitching] All files ready for session_${sessionId}/task${taskNumber} — starting FFmpeg`);
  stitch(taskDir, screenPath, webcamPath, audioPath);
}
