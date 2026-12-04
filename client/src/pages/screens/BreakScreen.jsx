// BreakScreen.jsx - Mid-experiment break screen with countdown timer.
//
// Shown between Task 2 and Task 3. The participant rests and
// presses the button when they are ready to continue, or waits for
// the timer to expire.

import { useEffect, useState } from "react";
import "./Screens.css";
import "./BreakScreen.css"

export default function BreakScreen({ onContinue }) {
  // ── Timer settings (read from localStorage, set by researcher in admin) ──
  const [startTimer] = useState(() => {
    const saved = localStorage.getItem("startTimer");
    return saved === null ? true : saved === "true";
  });

  const [showTimer] = useState(() => {
    const saved = localStorage.getItem("showTimer");
    return saved === null ? true : saved === "true";
  });

  const [breakSeconds] = useState(() => {
    const saved = localStorage.getItem("breakTime");
    const time = saved ? JSON.parse(saved) : "8";

    const parsed = Number(time);
    const safeMinutes = Number.isFinite(parsed) && parsed > 0 ? parsed : 4;

    return safeMinutes * 60;
  });

  const [secondsLeft, setSecondsLeft] = useState(breakSeconds);

  // Countdown timer for the break
  useEffect(() => {
    if (!startTimer) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onContinue(); // Auto-continue when timer expires
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [startTimer, onContinue]);

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return (
    <div className="screen-page-break">
      <div className="screen-card-break">
        <h1 className="screen-title-break">Break Time!!!</h1>
        <p className="screen-sub">
          You&apos;ve completed the first half of the experiment. Take a short
          break - there is no rush. Do whatever y'all want.
        </p>
        <p className="screen-body-text">
          Press the button below when you are ready to continue with the second
          half.
        </p>

        {/* Break timer display */}
        {startTimer && showTimer && (
          <div style={{
            fontSize: "1.5rem",
            fontWeight: "700",
            margin: "1.5rem 0",
            color: "var(--color-text-primary)",
          }}>
            Time Remaining: {formatTime(secondsLeft)}
          </div>
        )}

        <button className="screen-btn-break" onClick={onContinue}>
          Finish Break
        </button>
      </div>
    </div>
  );
}