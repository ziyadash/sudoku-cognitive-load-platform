// useVideoRecorder.js - Hook for per-task webcam recording.
//
// Camera is requested once (requestCamera) and cached globally so it
// survives StrictMode remounts.
//
// startRecording() is synchronous (wraps cached stream), avoiding
// race conditions in useEffect.
//
// Usage:
// - Call requestCamera() once before tasks
// - Call startRecording() in task useEffect
// - Cleanup: stopAndUpload(sessionId, taskNumber)
// - Call releaseCamera() at session end

import { useCallback, useRef } from "react";

// Module-level cache - persists across hook instances and component remounts.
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

export default function useVideoRecorder() {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  // Requests camera access once and caches the stream at module level.
  // Safe to call multiple times - returns immediately if stream is already active.
  // Audio is excluded here (handled separately - see H18ADATE-48).
  const requestCamera = useCallback(async () => {
    if (_stream?.active) return true;

    try {
      _stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      return true;
    } catch (err) {
      console.warn("[useVideoRecorder] Camera unavailable:", err);
      _stream = null;
      return false;
    }
  }, []);

  // Starts recording using the cached stream. Synchronous - no async work here,
  // so it is safe to call inside a useEffect without a race condition.
  const startRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") return; // Guard against double-start.

    chunksRef.current = [];
    mediaRecorderRef.current = null;

    if (!_stream?.active) {
      console.warn("[useVideoRecorder] No active stream - skipping recording.");
      return;
    }

    try {
      const mimeType = chooseMimeType();
      const recorder = new MediaRecorder(_stream, mimeType ? { mimeType } : {});

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.start(1000); // Collect a chunk every second.
      mediaRecorderRef.current = recorder;
    } catch (err) {
      console.warn("[useVideoRecorder] Failed to start MediaRecorder:", err);
    }
  }, []);

  // Stops the active recording and POSTs the video blob to the backend.
  // The upload is fire-and-forget - the experiment stage advances immediately.
  const stopAndUpload = useCallback((sessionId, taskNumber) => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      return; // Nothing recording for this task.
    }

    recorder.onstop = async () => {
      if (chunksRef.current.length === 0) {
        console.warn("[useVideoRecorder] No chunks for task", taskNumber);
        return;
      }

      const mimeType = recorder.mimeType || "video/webm";
      const ext = mimeType.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunksRef.current, { type: mimeType });

      const formData = new FormData();
      formData.append("sessionId", sessionId);
      formData.append("taskNumber", String(taskNumber));
      formData.append("video", blob, `video.${ext}`);

      try {
        await fetch("http://localhost:3001/upload-video-recording", {
          method: "POST",
          body: formData,
        });
        console.log("[useVideoRecorder] Upload complete for task", taskNumber);
      } catch (err) {
        console.error("[useVideoRecorder] Upload failed for task", taskNumber, err);
      }

      chunksRef.current = [];
      mediaRecorderRef.current = null;
    };

    recorder.stop();
  }, []);

  // Stops all camera tracks and clears the module-level stream reference.
  // Call this when the session ends (e.g. ThankYouScreen).
  const releaseCamera = useCallback(() => {
    _stream?.getTracks().forEach((t) => t.stop());
    _stream = null;
  }, []);

  return { requestCamera, startRecording, stopAndUpload, releaseCamera };
}
