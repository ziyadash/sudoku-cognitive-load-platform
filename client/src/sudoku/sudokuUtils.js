export function buildGrid(puzzle) {
  return puzzle.map((row) =>
    row.map((value) => ({
      value: value || null,
      given: value !== 0,
    }))
  )
}

export function cloneGrid(grid) {
  return grid.map((row) => row.map((cell) => ({ ...cell })))
}

export function setCellValue(grid, row, col, num) {
  const next = cloneGrid(grid)
  next[row][col].value = next[row][col].value === num ? null : num
  return next
}

export function clearCellValue(grid, row, col) {
  const next = cloneGrid(grid)
  next[row][col].value = null
  return next
}

export function matchesSolution(grid, solution) {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col].value !== solution[row][col]) {
        return false
      }
    }
  }
  return true
}

export function createInitialGrid(puzzleData) {
  return buildGrid(puzzleData.puzzle)
}

export function isValidPlacement(grid, row, col, num) {
  for (let i = 0; i < 9; i++) {
    if (i !== col && grid[row][i].value === num) return false
    if (i !== row && grid[i][col].value === num) return false
  }
  const boxRow = Math.floor(row / 3) * 3
  const boxCol = Math.floor(col / 3) * 3
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (r !== row && c !== col && grid[r][c].value === num) return false
    }
  }
  return true
}

export function solveSudoku(numGrid) {
  const board = numGrid.map(row => [...row])
  const solutions = new Set()

  function isValid(board, row, col, num) {
    for (let i = 0; i < 9; i++) {
      if (board[row][i] === num) return false
      if (board[i][col] === num) return false
    }
    const boxRow = Math.floor(row / 3) * 3
    const boxCol = Math.floor(col / 3) * 3
    for (let r = boxRow; r < boxRow + 3; r++) {
      for (let c = boxCol; c < boxCol + 3; c++) {
        if (board[r][c] === num) return false
      }
    }
    return true
  }

  function solve() {
    if (solutions.size > 1) return
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0) {
          for (let num = 1; num <= 9; num++) {
            if (isValid(board, r, c, num)) {
              board[r][c] = num
              solve()
              board[r][c] = 0
            }
          }
          return
        }
      }
    }
    solutions.add(board.flat().join(''))
  }

  solve()

  if (solutions.size === 0) return null
  if (solutions.size > 1) throw new Error('This puzzle has multiple solutions. Please add more clues to make the solution unique.')
  const chars = [...solutions][0].split('').map(Number)
  return Array.from({ length: 9 }, (_, r) => chars.slice(r * 9, r * 9 + 9))
}