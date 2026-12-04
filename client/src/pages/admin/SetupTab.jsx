import { useState } from "react";
import { PUZZLES } from "../../sudoku/puzzles";
import {
  setCellValue,
  clearCellValue,
  solveSudoku,
  isValidPlacement,
} from "../../sudoku/sudokuUtils";
import SudokuGrid from "../../components/SudokuGrid";

// ── Grid conversion helpers ───────────────────────────────────────────────────

function numberGridToEditable(numGrid) {
  return numGrid.map((row) =>
    row.map((value) => ({ value: value || null, given: false }))
  );
}

function editableToNumberGrid(grid) {
  return grid.map((row) => row.map((cell) => cell.value || 0));
}

function emptyEditableGrid() {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => ({ value: null, given: false }))
  );
}

// ── PuzzleEditor sub-component ────────────────────────────────────────────────

function PuzzleEditor({
  puzzleGrid,
  solutionGrid,
  onPuzzleChange,
  onSolutionChange,
  onRemove,
  label,
}) {
  const [editMode, setEditMode] = useState("puzzle");
  const [selectedCell, setSelectedCell] = useState(null);
  const [solveError, setSolveError] = useState(null);

  const grid = editMode === "puzzle" ? puzzleGrid : solutionGrid;

  function handleCellSelect(row, col) {
    setSelectedCell((prev) =>
      prev?.row === row && prev?.col === col ? null : { row, col }
    );
  }

  function handleNumberInput(row, col, num) {
    if (editMode === "puzzle") {
      if (!isValidPlacement(puzzleGrid, row, col, num)) return;
      onPuzzleChange(setCellValue(puzzleGrid, row, col, num));
    } else {
      if (!isValidPlacement(solutionGrid, row, col, num)) return;
      onSolutionChange(setCellValue(solutionGrid, row, col, num));
    }
    setSelectedCell({ row, col });
  }

  function handleErase() {
    if (!selectedCell) return;
    const { row, col } = selectedCell;
    if (editMode === "puzzle") {
      onPuzzleChange(clearCellValue(puzzleGrid, row, col));
    } else {
      onSolutionChange(clearCellValue(solutionGrid, row, col));
    }
  }

  function handleClear() {
    if (editMode === "puzzle") {
      onPuzzleChange(emptyEditableGrid());
    } else {
      onSolutionChange(emptyEditableGrid());
    }
    setSelectedCell(null);
    setSolveError(null);
  }

  function handleSwitchToSolution() {
    setSolveError(null);
    const numGrid = editableToNumberGrid(puzzleGrid);
    const filledCount = numGrid.flat().filter((v) => v !== 0).length;
    if (filledCount < 17) {
      setSolveError(
        "Puzzle needs at least 17 clues for a unique solution. Please add more numbers."
      );
      setEditMode("solution");
      return;
    }
    let solved;
    try {
      solved = solveSudoku(numGrid);
    } catch (e) {
      setSolveError(e.message);
      setEditMode("solution");
      return;
    }
    if (!solved) {
      setSolveError(
        "This puzzle has no valid solution. Please check the board for conflicts."
      );
      setEditMode("solution");
      return;
    }
    onSolutionChange(numberGridToEditable(solved));
    setEditMode("solution");
    setSelectedCell(null);
  }

  return (
    <div className="settings-card" style={{ marginBottom: "20px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <h3 className="settings-card-title" style={{ margin: 0 }}>
          {label}
        </h3>
        {onRemove && (
          <button
            type="button"
            style={{
              background: "#dc2626",
              color: "white",
              border: "none",
              borderRadius: "8px",
              padding: "8px 16px",
              fontWeight: 600,
              cursor: "pointer",
            }}
            onClick={onRemove}
          >
            Remove
          </button>
        )}
      </div>

      <div className="puzzle-editor-tabs">
        <button
          type="button"
          className={editMode === "puzzle" ? "puzzle-editor-tab active" : "puzzle-editor-tab"}
          onClick={() => {
            setEditMode("puzzle");
            setSelectedCell(null);
            setSolveError(null);
          }}
        >
          Puzzle (Starting State)
        </button>
        <button
          type="button"
          className={editMode === "solution" ? "puzzle-editor-tab active" : "puzzle-editor-tab"}
          onClick={handleSwitchToSolution}
        >
          Solution
        </button>
      </div>

      {solveError && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "8px",
            padding: "12px 16px",
            marginBottom: "16px",
            color: "#dc2626",
            fontWeight: 500,
          }}
        >
          {solveError}
        </div>
      )}

      <div className="puzzle-editor-grid">
        <SudokuGrid
          grid={grid}
          selectedCell={selectedCell}
          onCellSelect={handleCellSelect}
          onNumberInput={handleNumberInput}
          onErase={handleErase}
          disableSameValueHighlight
        />
      </div>
      <p style={{ textAlign: "center", color: "#888", fontSize: "0.85rem", margin: "8px 0 0" }}>
        Click a cell and type 1–9 to fill. Press Backspace or Delete to erase.
      </p>

      <button type="button" className="puzzle-editor-clear-btn" onClick={handleClear}>
        Clear Board
      </button>
    </div>
  );
}

// ── SetupTab ──────────────────────────────────────────────────────────────────

export default function SetupTab() {
  const [customPuzzles, setCustomPuzzles] = useState(() =>
    PUZZLES.map((p) => ({
      puzzle: numberGridToEditable(p.puzzle),
      solution: numberGridToEditable(p.solution),
    }))
  );
  const [puzzleSaveStatus, setPuzzleSaveStatus] = useState(null);

  function handleSavePuzzles() {
    const serialized = customPuzzles.map((p) => ({
      puzzle: editableToNumberGrid(p.puzzle),
      solution: editableToNumberGrid(p.solution),
    }));
    localStorage.setItem("customPuzzles", JSON.stringify(serialized));
    setPuzzleSaveStatus("Saved!");
    setTimeout(() => setPuzzleSaveStatus(null), 2000);
  }

  function handleResetPuzzles() {
    setCustomPuzzles(
      PUZZLES.map((p) => ({
        puzzle: numberGridToEditable(p.puzzle),
        solution: numberGridToEditable(p.solution),
      }))
    );
    localStorage.removeItem("customPuzzles");
    setPuzzleSaveStatus("Reset to defaults!");
    setTimeout(() => setPuzzleSaveStatus(null), 2000);
  }

  return (
    <>
      <div className="content-top">
        <h2 className="section-title">Puzzle Setup</h2>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {puzzleSaveStatus && (
            <span style={{ color: puzzleSaveStatus === "Saved!" ? "#16a34a" : "#dc2626", fontWeight: 600 }}>
              {puzzleSaveStatus}
            </span>
          )}
          <button type="button" className="side-btn" style={{ cursor: "pointer" }} onClick={handleSavePuzzles}>
            Save Puzzles
          </button>
          <button
            type="button"
            className="side-btn"
            style={{ background: "#dc2626", cursor: "pointer" }}
            onClick={handleResetPuzzles}
          >
            Reset Defaults
          </button>
        </div>
      </div>

      {customPuzzles.map((p, i) => (
        <PuzzleEditor
          key={i}
          label={`Puzzle ${i + 1}`}
          puzzleGrid={p.puzzle}
          solutionGrid={p.solution}
          onPuzzleChange={(next) =>
            setCustomPuzzles((prev) =>
              prev.map((item, idx) => (idx === i ? { ...item, puzzle: next } : item))
            )
          }
          onSolutionChange={(next) =>
            setCustomPuzzles((prev) =>
              prev.map((item, idx) => (idx === i ? { ...item, solution: next } : item))
            )
          }
          onRemove={null}
        />
      ))}
    </>
  );
}
