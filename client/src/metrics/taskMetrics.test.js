import { describe, it, expect } from 'vitest'
import { countAccuracy, buildTaskMetrics } from './taskMetrics.js'
import { buildGrid } from '../sudoku/sudokuUtils.js'

// Build a fully-solved grid where every cell is a given (value matches solution)
function solvedGivenGrid(solution) {
  return solution.map(row =>
    row.map(value => ({ value, given: true }))
  )
}

// Build a grid with no givens and all values null (blank editable board)
function blankEditableGrid() {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => ({ value: null, given: false }))
  )
}

const SOLUTION = Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 9 }, (_, c) => (r * 9 + c) % 9 + 1)
)

describe('countAccuracy', () => {
  it('returns 100% accuracy when all given cells match the solution', () => {
    const grid = solvedGivenGrid(SOLUTION)
    const result = countAccuracy(grid, SOLUTION)
    expect(result.correctSquares).toBe(81)
    expect(result.totalSquares).toBe(81)
    expect(result.accuracyPercent).toBe(100)
  })

  it('returns editableAccuracyPercent = 100 when there are no editable squares', () => {
    const grid = solvedGivenGrid(SOLUTION)
    const result = countAccuracy(grid, SOLUTION)
    expect(result.editableSquares).toBe(0)
    expect(result.editableAccuracyPercent).toBe(100)
  })

  it('counts only correct editable squares separately', () => {
    // Grid where first cell is editable and correct, rest are given and correct
    const grid = solvedGivenGrid(SOLUTION)
    grid[0][0] = { value: SOLUTION[0][0], given: false }
    const result = countAccuracy(grid, SOLUTION)
    expect(result.editableSquares).toBe(1)
    expect(result.correctEditableSquares).toBe(1)
    expect(result.editableAccuracyPercent).toBe(100)
  })

  it('counts an incorrect editable cell as wrong', () => {
    const grid = solvedGivenGrid(SOLUTION)
    grid[0][0] = { value: null, given: false } // wrong (null !== SOLUTION[0][0])
    const result = countAccuracy(grid, SOLUTION)
    expect(result.editableSquares).toBe(1)
    expect(result.correctEditableSquares).toBe(0)
    expect(result.editableAccuracyPercent).toBe(0)
    expect(result.correctSquares).toBe(80)
  })
})

describe('buildTaskMetrics', () => {
  const puzzleData = { solution: SOLUTION }
  const grid = solvedGivenGrid(SOLUTION)
  const startedAtMs = 1_700_000_000_000
  const endedAtMs   = 1_700_000_060_000 // 60 seconds later

  it('returns correct scalar fields', () => {
    const result = buildTaskMetrics({
      sessionId: 'sess-1',
      taskNumber: 2,
      puzzleData,
      grid,
      startedAtMs,
      endedAtMs,
      completionReason: 'completed',
      moves: [],
      backtrackingCount: 0,
    })

    expect(result.sessionId).toBe('sess-1')
    expect(result.taskNumber).toBe(2)
    expect(result.durationMs).toBe(60_000)
    expect(result.completionReason).toBe('completed')
    expect(result.moveCount).toBe(0)
    expect(result.backtrackingCount).toBe(0)
    expect(result.accuracyPercent).toBe(100)
  })

  it('computes interactionLatencySummary with correct p50 and p95', () => {
    // latencies: [10, 20, 30, 40, 50] sorted → p50 = 30, p95 = 50
    const moves = [
      { latencySincePreviousMs: 10 },
      { latencySincePreviousMs: 20 },
      { latencySincePreviousMs: 30 },
      { latencySincePreviousMs: 40 },
      { latencySincePreviousMs: 50 },
    ]

    const result = buildTaskMetrics({
      sessionId: 'sess-2',
      taskNumber: 1,
      puzzleData,
      grid,
      startedAtMs,
      endedAtMs,
      completionReason: 'timeout',
      moves,
      backtrackingCount: 1,
    })

    expect(result.moveCount).toBe(5)
    expect(result.interactionLatencySummary.count).toBe(5)
    expect(result.interactionLatencySummary.min).toBe(10)
    expect(result.interactionLatencySummary.max).toBe(50)
    expect(result.interactionLatencySummary.mean).toBe(30)
    expect(result.interactionLatencySummary.p50).toBe(30)
    expect(result.interactionLatencySummary.p95).toBe(50)
  })

  it('returns null latency stats when there are no moves with latency', () => {
    const result = buildTaskMetrics({
      sessionId: 'sess-3',
      taskNumber: 1,
      puzzleData,
      grid,
      startedAtMs,
      endedAtMs,
      completionReason: 'completed',
      moves: [],
      backtrackingCount: 0,
    })

    expect(result.interactionLatencySummary.count).toBe(0)
    expect(result.interactionLatencySummary.p50).toBeNull()
    expect(result.interactionLatencySummary.p95).toBeNull()
  })
})
