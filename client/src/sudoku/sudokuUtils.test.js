import { describe, it, expect } from 'vitest'
import {
  buildGrid,
  cloneGrid,
  setCellValue,
  clearCellValue,
  matchesSolution,
  createInitialGrid,
  isValidPlacement,
  solveSudoku,
} from './sudokuUtils.js'

const EMPTY_ROW = [0, 0, 0, 0, 0, 0, 0, 0, 0]
const emptyPuzzle = Array(9).fill(EMPTY_ROW)

function makeGrid(puzzle) {
  return buildGrid(puzzle)
}

describe('buildGrid', () => {
  it('converts 0 to {value: null, given: false}', () => {
    const grid = buildGrid(emptyPuzzle)
    expect(grid[0][0]).toEqual({ value: null, given: false })
  })

  it('converts non-zero to {value: n, given: true}', () => {
    const puzzle = emptyPuzzle.map((r, i) => i === 0 ? [5, ...r.slice(1)] : r)
    const grid = buildGrid(puzzle)
    expect(grid[0][0]).toEqual({ value: 5, given: true })
  })
})

describe('cloneGrid', () => {
  it('returns a deep copy', () => {
    const grid = buildGrid(emptyPuzzle)
    const clone = cloneGrid(grid)
    clone[0][0].value = 9
    expect(grid[0][0].value).toBeNull()
  })
})

describe('setCellValue', () => {
  it('sets a cell value', () => {
    const grid = buildGrid(emptyPuzzle)
    const next = setCellValue(grid, 0, 0, 3)
    expect(next[0][0].value).toBe(3)
  })

  it('toggles to null when same value is set again', () => {
    const grid = buildGrid(emptyPuzzle)
    const with3 = setCellValue(grid, 0, 0, 3)
    const toggled = setCellValue(with3, 0, 0, 3)
    expect(toggled[0][0].value).toBeNull()
  })

  it('does not mutate the original grid', () => {
    const grid = buildGrid(emptyPuzzle)
    setCellValue(grid, 0, 0, 7)
    expect(grid[0][0].value).toBeNull()
  })
})

describe('clearCellValue', () => {
  it('sets cell value to null', () => {
    const grid = buildGrid(emptyPuzzle)
    const withVal = setCellValue(grid, 1, 1, 5)
    const cleared = clearCellValue(withVal, 1, 1)
    expect(cleared[1][1].value).toBeNull()
  })
})

describe('matchesSolution', () => {
  it('returns true when grid matches solution', () => {
    const puzzle = Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => (r * 9 + c) % 9 + 1)
    )
    const grid = buildGrid(puzzle)
    const solution = puzzle
    expect(matchesSolution(grid, solution)).toBe(true)
  })

  it('returns false when any cell differs', () => {
    const puzzle = Array.from({ length: 9 }, () => Array(9).fill(1))
    const grid = buildGrid(puzzle)
    const solution = Array.from({ length: 9 }, () => Array(9).fill(1))
    solution[4][4] = 2
    expect(matchesSolution(grid, solution)).toBe(false)
  })
})

describe('createInitialGrid', () => {
  it('produces the same grid as buildGrid on puzzleData.puzzle', () => {
    const puzzleData = { puzzle: emptyPuzzle }
    expect(createInitialGrid(puzzleData)).toEqual(buildGrid(emptyPuzzle))
  })
})

describe('isValidPlacement', () => {
  it('accepts a placement with no conflicts', () => {
    const grid = buildGrid(emptyPuzzle)
    expect(isValidPlacement(grid, 0, 0, 5)).toBe(true)
  })

  it('rejects a duplicate in the same row', () => {
    const grid = buildGrid(emptyPuzzle)
    const next = setCellValue(grid, 0, 3, 5)
    expect(isValidPlacement(next, 0, 0, 5)).toBe(false)
  })

  it('rejects a duplicate in the same column', () => {
    const grid = buildGrid(emptyPuzzle)
    const next = setCellValue(grid, 3, 0, 5)
    expect(isValidPlacement(next, 0, 0, 5)).toBe(false)
  })

  it('rejects a duplicate in the same 3×3 box', () => {
    const grid = buildGrid(emptyPuzzle)
    const next = setCellValue(grid, 1, 1, 5)
    expect(isValidPlacement(next, 0, 0, 5)).toBe(false)
  })
})

describe('solveSudoku', () => {
  it('solves a known valid puzzle', () => {
    // A well-known minimal sudoku puzzle
    const puzzle = [
      [5,3,0, 0,7,0, 0,0,0],
      [6,0,0, 1,9,5, 0,0,0],
      [0,9,8, 0,0,0, 0,6,0],

      [8,0,0, 0,6,0, 0,0,3],
      [4,0,0, 8,0,3, 0,0,1],
      [7,0,0, 0,2,0, 0,0,6],

      [0,6,0, 0,0,0, 2,8,0],
      [0,0,0, 4,1,9, 0,0,5],
      [0,0,0, 0,8,0, 0,7,9],
    ]
    const result = solveSudoku(puzzle)
    expect(result).not.toBeNull()
    // Verify every cell is filled 1-9
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        expect(result[r][c]).toBeGreaterThanOrEqual(1)
        expect(result[r][c]).toBeLessThanOrEqual(9)
      }
    }
    // Given cells are preserved
    expect(result[0][0]).toBe(5)
    expect(result[0][1]).toBe(3)
  })

  it('throws for a puzzle with multiple solutions', () => {
    // Nearly empty board — many solutions exist
    const puzzle = Array(9).fill(null).map(() => Array(9).fill(0))
    puzzle[0][0] = 1
    expect(() => solveSudoku(puzzle)).toThrow('multiple solutions')
  })

  it('returns null for an unsolvable board', () => {
    // One empty cell (row 0, col 8) whose row, col, and box together use all 9 digits,
    // leaving no legal placement — the solver cannot fill it and must return null.
    const puzzle = [
      [1,2,3, 4,5,6, 7,8,0], // row 0: 1-8 present; col 8 and box need 9 but col 8 has 9 below
      [4,5,6, 7,8,9, 1,2,3],
      [7,8,9, 1,2,3, 4,5,6],

      [2,3,4, 5,6,7, 8,9,1],
      [5,6,7, 8,9,1, 2,3,4],
      [8,9,1, 2,3,4, 5,6,7],

      [3,4,5, 6,7,8, 9,1,2],
      [6,7,8, 9,1,2, 3,4,5],
      [9,1,2, 3,4,5, 6,7,9], // col 8 has 9 at row 8 — makes row 0 col 8 impossible
    ]
    expect(solveSudoku(puzzle)).toBeNull()
  })
})
