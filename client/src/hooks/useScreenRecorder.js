// useScreenRecorder.js - Hook for per-task screen capture recording.
//
// Mirrors useVideoRecorder.js but captures the display via getDisplayMedia.
//
// IMPORTANT: requestScreen() must be called from a user gesture (e.g. a
// button click). Unlike getUserMedia, getDisplayMedia will always throw if
// called outside a gesture context. In ExperimentPage this is done when the
// participant clicks Continue on the instructions screen.
//
// Capture settings: 5 FPS at 1280px wide - balances file size against
// legibility for a Sudoku task where precise timing matters more than
// smooth playback.
//
// Usage:
// - Call requestScreen() from a user gesture before tasks begin
// - Call startRecording() in task useEffect
// - Cleanup: stopAndUpload(sessionId, taskNumber)
// - Call releaseScreen() at session end

import { useCallback, useRef } from "react";

let _stream = null;

// Picks the best supported video MIME type for MediaRecorder.
// Defined outside the hook so it is never recreated on re-render.
function chooseMimeType() {
  const candidates = [
    "video/webm;codecs=vp8",
    "video/webm;codecs=vp9",
    "video/webm",
    "video/mp4",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

export default function useScreenRecorder() {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  // Requests display capture and caches the stream at module level.
  // Must be called from a user gesture - getDisplayMedia will throw otherwise.
  // Safe to call multiple times - returns immediately if stream is still active.
  const requestScreen = useCallback(async () => {
    if (_stream?.active) return true;

    try {
      _stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5, width: 1280 },
        audio: false,
      });

      // If task is complete creats a new recorder instead of using a dead one
      _stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        _stream = null;
      });

      return true;
    } catch (err) {
      console.warn("[useScreenRecorder] Screen capture unavailable:", err);
      _stream = null;
      return false;
    }
  }, []);

  // Starts recording using the cached stream. Synchronous - safe to call
  // inside a useEffect without a race condition.
  const startRecording = useCallback(async() => {
    if (mediaRecorderRef.current?.state === "recording") return;

    chunksRef.current = [];
    mediaRecorderRef.current = null;

    if (!_stream?.active) {
      console.warn("[useScreenRecorder] No active stream - skipping recording.");
      return;
    }

    try {
      const mimeType = chooseMimeType();
      const recorder = new MediaRecorder(_stream, mimeType ? { mimeType } : {});

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.start(1000);
      mediaRecorderRef.current = recorder;
    } catch (err) {
      console.warn("[useScreenRecorder] Failed to start MediaRecorder:", err);
    }
  }, []);

  // Stops the active recording and POSTs the screen blob to the backend.
  // Fire-and-forget - the experiment stage advances immediately.
  const stopAndUpload = useCallback((sessionId, taskNumber) => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;

    recorder.onstop = async () => {
      if (chunksRef.current.length === 0) {
        console.warn("[useScreenRecorder] No chunks for task", taskNumber);
        return;
      }

      const mimeType = recorder.mimeType || "video/webm";
      const ext = mimeType.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunksRef.current, { type: mimeType });

      const formData = new FormData();
      formData.append("sessionId", sessionId);
      formData.append("taskNumber", String(taskNumber));
      formData.append("screen", blob, `screen.${ext}`);

      try {
        await fetch("http://localhost:3001/upload-screen-recording", {
          method: "POST",
          body: formData,
        });
        console.log("[useScreenRecorder] Upload complete for task", taskNumber);
      } catch (err) {
        console.error("[useScreenRecorder] Upload failed for task", taskNumber, err);
      }

      chunksRef.current = [];
      mediaRecorderRef.current = null;
    };

    recorder.stop();
  }, []);

  // Releases all display capture tracks and clears the cached stream.
  const releaseScreen = useCallback(() => {
    _stream?.getTracks().forEach((t) => t.stop());
    _stream = null;
  }, []);

  return { requestScreen, startRecording, stopAndUpload, releaseScreen };
}
