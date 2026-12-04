// useAudioRecorder.js - Hook for per-task microphone recording.
//
// Mirrors useVideoRecorder.js but captures audio-only via getUserMedia.
// Microphone is requested once (requestMicrophone) and cached globally so
// it survives StrictMode remounts.
//
// startRecording() is synchronous (wraps cached stream), avoiding
// race conditions in useEffect.
//
// Usage:
// - Call requestMicrophone() once before tasks
// - Call startRecording() in task useEffect
// - Cleanup: stopAndUpload(sessionId, taskNumber)
// - Call releaseMicrophone() at session end

import { useCallback, useRef } from "react";

// Module-level cache - persists across hook instances and component remounts.
let _stream = null;

// Picks the best supported audio MIME type for MediaRecorder.
// Defined outside the hook so it is never recreated on re-render.
function chooseMimeType() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

export default function useAudioRecorder() {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  // Requests microphone access once and caches the stream at module level.
  // Safe to call multiple times - returns immediately if stream is already active.
  const requestMicrophone = useCallback(async () => {
    if (_stream?.active) return; // Already have a live stream.

    try {
      _stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
    } catch (err) {
      console.warn("[useAudioRecorder] Microphone unavailable:", err);
      _stream = null;
    }
  }, []);

  // Starts recording using the cached stream. Synchronous - no async work here,
  // so it is safe to call inside a useEffect without a race condition.
  const startRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") return; // Guard against double-start.

    chunksRef.current = [];
    mediaRecorderRef.current = null;

    if (!_stream?.active) {
      console.warn("[useAudioRecorder] No active stream - skipping recording.");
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
      console.warn("[useAudioRecorder] Failed to start MediaRecorder:", err);
    }
  }, []);

  // Stops the active recording and POSTs the audio blob to the backend.
  // The upload is fire-and-forget - the experiment stage advances immediately.
  const stopAndUpload = useCallback((sessionId, taskNumber) => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      return; // Nothing recording for this task.
    }

    recorder.onstop = async () => {
      if (chunksRef.current.length === 0) {
        console.warn("[useAudioRecorder] No chunks for task", taskNumber);
        return;
      }

      const mimeType = recorder.mimeType || "audio/webm";
      const ext = mimeType.includes("ogg") ? "ogg" : "webm";
      const blob = new Blob(chunksRef.current, { type: mimeType });

      const formData = new FormData();
      formData.append("sessionId", sessionId);
      formData.append("taskNumber", String(taskNumber));
      formData.append("audio", blob, `audio.${ext}`);

      try {
        await fetch("http://localhost:3001/upload-audio-recording", {
          method: "POST",
          body: formData,
        });
        console.log("[useAudioRecorder] Upload complete for task", taskNumber);
      } catch (err) {
        console.error("[useAudioRecorder] Upload failed for task", taskNumber, err);
      }

      chunksRef.current = [];
      mediaRecorderRef.current = null;
    };

    recorder.stop();
  }, []);

  // Stops all microphone tracks and clears the module-level stream reference.
  // Call this when the session ends (e.g. ThankYouScreen).
  const releaseMicrophone = useCallback(() => {
    _stream?.getTracks().forEach((t) => t.stop());
    _stream = null;
  }, []);

  return { requestMicrophone, startRecording, stopAndUpload, releaseMicrophone };
}