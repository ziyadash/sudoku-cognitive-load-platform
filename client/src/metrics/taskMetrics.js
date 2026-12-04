import { makeReadable } from "../utils/time";

function percentile(sortedValues, p) {
  if (sortedValues.length === 0) return null;
  const index = Math.ceil((p / 100) * sortedValues.length) - 1;
  return sortedValues[Math.max(0, Math.min(index, sortedValues.length - 1))];
}

function summariseLatencies(latencies) {
  if (!latencies.length) {
    return {
      count: 0,
      min: null,
      max: null,
      mean: null,
      p50: null,
      p95: null,
    };
  }

  const sorted = [...latencies].sort((a, b) => a - b);
  const sum = latencies.reduce((a, b) => a + b, 0);

  return {
    count: latencies.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: sum / latencies.length,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
  };
}

export function countAccuracy(grid, solution) {
  let correctSquares = 0;
  let correctEditableSquares = 0;
  let editableSquares = 0;

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      const isGiven = grid[row][col].given;
      const value = grid[row][col].value;
      const correct = value === solution[row][col];

      if (correct) correctSquares += 1;
      if (!isGiven) {
        editableSquares += 1;
        if (correct) correctEditableSquares += 1;
      }
    }
  }

  return {
    correctSquares,
    totalSquares: 81,
    accuracyPercent: (correctSquares / 81) * 100,
    editableSquares,
    correctEditableSquares,
    editableAccuracyPercent:
      editableSquares === 0 ? 100 : (correctEditableSquares / editableSquares) * 100,
  };
}

export function buildTaskMetrics({
  sessionId,
  taskNumber,
  puzzleData,
  grid,
  startedAtMs,
  endedAtMs,
  completionReason,
  moves,
  backtrackingCount,
}) {
  const accuracy = countAccuracy(grid, puzzleData.solution);
  const interactionLatencies = moves
    .map((m) => m.latencySincePreviousMs)
    .filter((v) => typeof v === "number");

  return {
    sessionId,
    taskNumber,
    startedAtMs: startedAtMs,
    endedAtMs: endedAtMs,
    readableStartedAt: makeReadable(startedAtMs),
    readableEndedAt: makeReadable(endedAtMs),
    durationMs: endedAtMs - startedAtMs,
    completionReason,

    correctSquares: accuracy.correctSquares,
    fillableSquares: accuracy.totalSquares,
    accuracyPercent: Number(accuracy.accuracyPercent.toFixed(2)),

    participantEditableSquares: accuracy.editableSquares,
    correctEditableSquares: accuracy.correctEditableSquares,
    editableAccuracyPercent: Number(accuracy.editableAccuracyPercent.toFixed(2)),

    backtrackingCount,
    moveCount: moves.length,

    interactionLatencyMs: interactionLatencies,
    interactionLatencySummary: summariseLatencies(interactionLatencies),

    moves,
  };
}