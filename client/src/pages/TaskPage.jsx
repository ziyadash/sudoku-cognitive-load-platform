// TaskPage.jsx - Single-task Sudoku screen.
//
// Displays one Sudoku puzzle and calls onComplete() when the participant
// finishes. Flow management (which puzzle comes next, surveys, etc.) is
// handled entirely by ExperimentPage - this component just plays one task.
//
// Three events all funnel into onComplete():
//   1. Puzzle solved  - participant fills the grid correctly.
//   2. Timer expires  - countdown reaches zero.
//   3. Finish Task    - researcher/participant manually ends the task.
//
// Props:
//   taskNumber  - display number shown in the title (1-4)
//   puzzleData  - { puzzle, solution } object for this task
//   onComplete  - called when the task ends for any reason

import { useCallback, useEffect, useRef, useState } from "react";
import SudokuGrid from "../components/SudokuGrid";
import NumberPanel from "../components/NumberPanel";
import { buildTaskMetrics } from "../metrics/taskMetrics";
import { saveTaskMetrics } from "../metrics/taskMetricsApi";
import { makeReadable } from "../utils/time";
import {
  clearCellValue,
  createInitialGrid,
  setCellValue,
} from "../sudoku/sudokuUtils";
import "../App.css";

export default function TaskPage({ taskNumber, puzzleData, onComplete, sessionId, onDiscard }) {
  // Initialise the grid from the puzzle data passed in by ExperimentPage.
  const [grid, setGrid] = useState(() => createInitialGrid(puzzleData));
  const [selectedCell, setSelectedCell] = useState(null);

  // ── Timer settings (read from localStorage, set by researcher in admin) ──
  const [startTimer] = useState(() => {
    const saved = localStorage.getItem("startTimer");
    return saved === null ? true : saved === "true";
  });

  const [showTimer] = useState(() => {
    const saved = localStorage.getItem("showTimer");
    return saved === null ? true : saved === "true";
  });

  const [timerSeconds] = useState(() => {
    const saved = localStorage.getItem("taskTimes");
    const times = saved ? JSON.parse(saved) : ["8", "8", "8", "8"];

    const index = taskNumber - 1;

    const parsed = Number(times[index]);
    const safeMinutes = Number.isFinite(parsed) && parsed > 0 ? parsed : 8;

    return safeMinutes * 60;
  });

  const [secondsLeft, setSecondsLeft] = useState(timerSeconds);
  const [isPaused, setIsPaused] = useState(false);
  const [showPasswordCard, setShowPasswordCard] = useState(false);
  const [pausePassword, setPausePassword] = useState("");
  const [pausePasswordError, setPausePasswordError] = useState("");
  const [showConfirmFinish, setShowConfirmFinish] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [metricsError, setMetricsError] = useState(null);
  const [discardError, setDiscardError] = useState(null);

  const taskStartedAtRef = useRef(null);
  const lastActionAtRef = useRef(null);
  const moveIndexRef = useRef(0);
  const backtrackingCountRef = useRef(0);
  const movesRef = useRef([]);
  const isFinalizingRef = useRef(false);

  // Keep a ref to onComplete so the timer interval closure always calls the
  // latest version without needing it as a useEffect dependency.
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);


  useEffect(() => {
    if (taskStartedAtRef.current === null) {
      taskStartedAtRef.current = Date.now();
    }
  }, []);

  const finalizeTask = useCallback(async (completionReason, finalGrid) => {
    if (isFinalizingRef.current) return;
    isFinalizingRef.current = true;

    const startedAtMs =
      taskStartedAtRef.current === null ? Date.now() : taskStartedAtRef.current;

    const endedAtMs = Date.now();

    const metrics = buildTaskMetrics({
      sessionId,
      taskNumber,
      puzzleData,
      grid: finalGrid,
      startedAtMs,
      endedAtMs,
      completionReason,
      moves: movesRef.current,
      backtrackingCount: backtrackingCountRef.current,
    });

    try {
      const result = await saveTaskMetrics(metrics);
      console.log("Task metrics saved:", result);
      onCompleteRef.current();
    } catch (err) {
      console.error("Failed to save task metrics:", err);
      setMetricsError(err.message || "Unknown error");
    }
  }, [sessionId, taskNumber, puzzleData]);

  // Countdown timer - only runs when startTimer is enabled and not paused.
  // When it reaches zero it calls onComplete(), handing control back
  // to ExperimentPage which then shows the post-experiment survey screen.
  useEffect(() => {
    if (!startTimer || isPaused || isFinalizingRef.current) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          void finalizeTask("timer_expired", grid); // Timer expired - advance to next stage.
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [startTimer, isPaused, grid, finalizeTask]);

  useEffect(() => {
    if (!isPaused) {
      lastActionAtRef.current = null;
    }
  }, [isPaused]);

  function recordMove({ type, row, col, prevValue, nextValue }) {
    const now = Date.now();
    const latencySincePreviousMs =
      lastActionAtRef.current === null ? null : now - lastActionAtRef.current;

    const wasBacktrack = prevValue !== null && prevValue !== nextValue;

    if (wasBacktrack) {
      backtrackingCountRef.current += 1;
    }

    moveIndexRef.current += 1;

    movesRef.current.push({
      index: moveIndexRef.current,
      timestamp: new Date(now).toISOString(),
      readablet: makeReadable(now),
      elapsedMs: now - taskStartedAtRef.current,
      latencySincePreviousMs,
      type,
      row,
      col,
      prevValue,
      nextValue,
      isCorrectAfterMove: nextValue === puzzleData.solution[row][col],
      wasBacktrack,
    });

    lastActionAtRef.current = now;
  }

  function handleCellSelect(row, col) {
    // Clicking a given (pre-filled) cell deselects everything.
    if (grid[row][col].given) {
      setSelectedCell(null);
      return;
    }
    setSelectedCell((prev) =>
      prev?.row === row && prev?.col === col ? null : { row, col }
    );
  }

  function handleNumberDrop(row, col, num) {
    if (grid[row][col].given || isFinalizingRef.current) return;

    const prevValue = grid[row][col].value;
    const next = setCellValue(grid, row, col, num);
    const nextValue = next[row][col].value;

    if (prevValue === nextValue) {
      setSelectedCell({ row, col });
      return;
    }

    recordMove({
      type: "set",
      row,
      col,
      prevValue,
      nextValue,
    });

    setGrid(next);
    setSelectedCell({ row, col });
    // No auto-advance on solve - the task only ends when the Finish Task
    // button is pressed (or the timer expires).
  }

  function handleErase() {
    if (!selectedCell || isFinalizingRef.current) return;
    const { row, col } = selectedCell;
    if (grid[row][col].given) return;

    const prevValue = grid[row][col].value;
    if (prevValue === null) return;

    const next = clearCellValue(grid, row, col);

    recordMove({
      type: "erase",
      row,
      col,
      prevValue,
      nextValue: null,
    });

    setGrid(next);
  }

  async function handlePausePasswordSubmit(e) {
    e.preventDefault();
    setPausePasswordError("");
    try {
      const res = await fetch("http://localhost:3001/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pausePassword }),
      });
      const data = await res.json();
      if (data.success) {
        setPausePassword("");
        setShowPasswordCard(false);
        setIsPaused(true);
      } else {
        setPausePasswordError("Incorrect password.");
      }
    } catch {
      setPausePasswordError("Could not verify password.");
    }
  }

  // Manually ends the task - used by the researcher or participant when
  // they want to move on regardless of puzzle completion.
  function handleFinishTask() {
    setShowConfirmFinish(true);
  }

  async function handleDiscard() {
    if (!window.confirm("Discard this session? All recordings and data for this session will be permanently deleted.")) return;
    try {
      await onDiscard();
    } catch (err) {
      setDiscardError(err.message || "Failed to discard session. Please try again.");
    }
  }

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return (
    <div className="app">

      {/* Timer display - positioned top-right */}
      {startTimer && showTimer && (
        <div className="timer-display">
          Time Left: {formatTime(secondsLeft)}
        </div>
      )}

      <div className="pause-btn-area">
        <button
          className="instructions-btn"
          onClick={() => setShowInstructions(true)}
        >
          Instructions
        </button>

        <button
          className="pause-timer-btn"
          onClick={() => {
            setShowPasswordCard((v) => !v);
            setPausePassword("");
            setPausePasswordError("");
          }}
        >
          Pause Session
        </button>

        {showPasswordCard && (
          <div className="pause-password-card">
            <p className="pause-password-label">Admin password required to pause</p>
            <form onSubmit={handlePausePasswordSubmit} className="pause-password-form">
              <input
                className="pause-password-input"
                type="password"
                value={pausePassword}
                onChange={(e) => setPausePassword(e.target.value)}
                placeholder="Enter password"
                autoFocus
                autoComplete="current-password"
              />
              <button type="submit" className="pause-password-submit">Confirm</button>
            </form>
            {pausePasswordError && (
              <p className="pause-password-error">{pausePasswordError}</p>
            )}
          </div>
        )}
      </div>

      {/* Pause overlay */}
      {isPaused && (
        <div className="pause-overlay">
          <div className="pause-modal">
            <h2 className="pause-title">Timer Paused</h2>
            <p className="pause-sub">Session: {sessionId}</p>
            <div className="pause-actions">
              <button
                className="pause-action-btn pause-action-resume"
                onClick={() => setIsPaused(false)}
              >
                Resume
              </button>
              <button
                className="pause-action-btn pause-action-reset"
                onClick={() => {
                  setSecondsLeft(timerSeconds);
                  setIsPaused(false);
                  lastActionAtRef.current = null;
                }}
              >
                Reset Timer
              </button>
              <button
                className="pause-action-btn pause-action-discard"
                onClick={handleDiscard}
              >
                Discard Session
              </button>
            </div>
          </div>
        </div>
      )}

      {showInstructions && (
        <div className="instructions-overlay">
          <div className="instructions-modal">
            <div className="instructions-header">
              <h2 className="instructions-title">Instructions</h2>
              <button
                className="instructions-close-btn"
                onClick={() => setShowInstructions(false)}
              >
                ×
              </button>
            </div>

            <div className="instructions-body">
              <ul>
                <li>Drag a number from the panel on the right and drop it onto an empty cell in the grid.</li>
                <li>Select a cell first, then click a number in the panel to place it.</li>
                <li>Press <strong>Erase</strong> to remove a number from the selected cell.</li>
                <li>The countdown timer is shown in the top-right corner. When it reaches zero you will automatically move to the next step.</li>
                <li>Press <strong>Finish Task</strong> at the bottom of the screen when you are done.</li>
              </ul>
            </div>

            <div className="instructions-actions">
              <button
                className="instructions-ok-btn"
                onClick={() => setShowInstructions(false)}
              >
                Back to Task
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Title uses task number rather than "Sudoku" per client feedback */}
      <h1 className="app-title">Task {taskNumber}</h1>

      <div className="game-container">
        <SudokuGrid
          grid={grid}
          selectedCell={selectedCell}
          onCellSelect={handleCellSelect}
          onNumberDrop={handleNumberDrop}
        />
        <NumberPanel onErase={handleErase} />
      </div>

      <button className="finish-task-btn" onClick={handleFinishTask}>
        Finish Task
      </button>
      {metricsError && (
        <div className="confirm-overlay">
          <div className="confirm-modal">
            <h2 className="confirm-title">Warning</h2>
            <p className="confirm-body">
              Task metrics could not be saved: {metricsError}
            </p>
            <div className="confirm-actions">
              <button
                className="confirm-btn confirm-btn-cancel"
                onClick={() => {
                  setMetricsError(null);
                  onCompleteRef.current();
                }}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirmFinish && (
      <div className="confirm-overlay">
        <div className="confirm-modal">
          <h2 className="confirm-title">Finish task?</h2>
          <p className="confirm-body">
            Are you sure you want to end this task? You won't be able to come back.
          </p>
          <div className="confirm-actions">
            <button
              className="confirm-btn confirm-btn-cancel"
              onClick={() => setShowConfirmFinish(false)}
            >
              Keep going
            </button>
            <button
              className="confirm-btn confirm-btn-finish"
              onClick={() => {
                setShowConfirmFinish(false);
                void finalizeTask("finish_button", grid);
              }}
            >
              Finish task
            </button>
          </div>
        </div>
      </div>
    )}
    {discardError && (
      <div className="confirm-overlay">
        <div className="confirm-modal">
          <h2 className="confirm-title">Discard Failed</h2>
          <p className="confirm-body">{discardError}</p>
          <div className="confirm-actions">
            <button
              className="confirm-btn confirm-btn-cancel"
              onClick={() => setDiscardError(null)}
            >
              OK
            </button>
          </div>
        </div>
      </div>
    )}
    </div>
  );
}