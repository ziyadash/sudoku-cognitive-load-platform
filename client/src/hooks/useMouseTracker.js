// useMouseTracker.js - Hook for per-task mouse event logging.
//
// Captures move, click, and scroll events while a task is active and
// POSTs them as a JSON array when the task ends.
//
// Coordinate system: clientX/clientY (viewport pixels, origin top-left).
// Timestamps: Date.now() in ms since epoch - aligns with the session clock
// shared by all other modalities.
//
// Sampling: mousemove is throttled to one event per SAMPLE_INTERVAL_MS to
// keep file sizes manageable without losing meaningful cursor path data.
//
// Usage:
// - Call startTracking() in task useEffect
// - Cleanup: stopAndUpload(sessionId, taskNumber)

import { useCallback, useRef } from "react";
import { makeReadable } from "../utils/time";

const DEFAULT_SAMPLE_INTERVAL_MS = 50;
const STORAGE_KEY = "mouseTrackingMs";


function getSampleIntervalMs() {
  const saved = localStorage.getItem(STORAGE_KEY);
  const parsed = Number(saved);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_SAMPLE_INTERVAL_MS;
  }

  return parsed;
}

export default function useMouseTracker() {
  const eventsRef = useRef([]);
  const lastMoveTRef = useRef(0);
  const listenersRef = useRef(null);

  const startTracking = useCallback(() => {
    eventsRef.current = [];
    lastMoveTRef.current = 0;

    const sampleIntervalMs = getSampleIntervalMs();

    const onMove = (e) => {
      const now = Date.now();
      if (now - lastMoveTRef.current < sampleIntervalMs) return;
      lastMoveTRef.current = now;
      eventsRef.current.push({
        type: "move",
        x: e.clientX,
        y: e.clientY,
        t: now,
        readablet: makeReadable(now),
      });
    };

    const onClick = (e) => {
      const now = Date.now();
      eventsRef.current.push({
        type: "click",
        x: e.clientX,
        y: e.clientY,
        button: e.button,
        t: now,
        readablet: makeReadable(now),
      });
    };

    const onScroll = () => {
      const now = Date.now();
      eventsRef.current.push({
        type: "scroll",
        x: window.scrollX,
        y: window.scrollY,
        t: now,
        readablet: makeReadable(now),
      });
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll);

    listenersRef.current = { onMove, onClick, onScroll };
  }, []);

  const checkMouse = useCallback(() => {
    return new Promise((resolve) => {
      let settled = false;

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("click", onClick);
        window.removeEventListener("wheel", onWheel);
        clearTimeout(timeoutId);
        resolve(ok);
      };

      const onMove = () => finish(true);
      const onClick = () => finish(true);
      const onWheel = () => finish(true);

      const timeoutId = setTimeout(() => finish(false), 3000);

      window.addEventListener("mousemove", onMove, { once: true });
      window.addEventListener("click", onClick, { once: true });
      window.addEventListener("wheel", onWheel, { once: true });
    });
  }, []);

  // Removes event listeners and POSTs the collected events to the backend.
  // Fire-and-forget - the experiment stage advances immediately.
  const stopAndUpload = useCallback((sessionId, taskNumber) => {
    const listeners = listenersRef.current;
    if (listeners) {
      window.removeEventListener("mousemove", listeners.onMove);
      window.removeEventListener("click", listeners.onClick);
      window.removeEventListener("scroll", listeners.onScroll);
      listenersRef.current = null;
    }

    const events = eventsRef.current;
    eventsRef.current = [];

    if (events.length === 0) {
      console.warn("[useMouseTracker] No events for task", taskNumber);
      return;
    }

    fetch("http://localhost:3001/upload-mouse-tracking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, taskNumber: String(taskNumber), events }),
    })
      .then(() => console.log("[useMouseTracker] Upload complete for task", taskNumber))
      .catch((err) => console.error("[useMouseTracker] Upload failed for task", taskNumber, err));
  }, []);

  return { startTracking, stopAndUpload, checkMouse };
}
