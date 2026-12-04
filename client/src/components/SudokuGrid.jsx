import { useState, useEffect, useMemo, memo } from 'react'
import './SudokuGrid.css'

function getRelatedCells(row, col) {
  const cells = new Set()
  for (let i = 0; i < 9; i++) {
    cells.add(`${row}-${i}`)
    cells.add(`${i}-${col}`)
  }
  const boxRow = Math.floor(row / 3) * 3
  const boxCol = Math.floor(col / 3) * 3
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      cells.add(`${r}-${c}`)
    }
  }
  cells.delete(`${row}-${col}`)
  return cells
}

const SudokuGrid = memo(function SudokuGrid({ grid, selectedCell, onCellSelect, onNumberDrop, onNumberInput, onErase, disableSameValueHighlight }) {
  const [dragOverCell, setDragOverCell] = useState(null)

  const highlightedCells = useMemo(
    () => selectedCell ? getRelatedCells(selectedCell.row, selectedCell.col) : new Set(),
    [selectedCell]
  )

  useEffect(() => {
    if (!onNumberInput) return

    function handleKeyDown(e) {
      if (!selectedCell) return
      const { row, col } = selectedCell
      if (grid[row][col].given) return

      const num = parseInt(e.key, 10)
      if (num >= 1 && num <= 9) {
        onNumberInput(row, col, num)
      } else if ((e.key === 'Backspace' || e.key === 'Delete') && onErase) {
        onErase()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedCell, grid, onNumberInput, onErase])

  function handleDragOver(e, row, col) {
    if (!onNumberDrop) return
    if (grid[row][col].given) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    setDragOverCell({ row, col })
  }

  function handleDragLeave() {
    setDragOverCell(null)
  }

  function handleDrop(e, row, col) {
    if (!onNumberDrop) return
    e.preventDefault()
    setDragOverCell(null)
    if (grid[row][col].given) return
    const num = parseInt(e.dataTransfer.getData('text/plain'), 10)
    if (!isNaN(num) && num >= 1 && num <= 9) {
      onNumberDrop(row, col, num)
    }
  }

  return (
    <div className="sudoku-grid">
      {grid.map((row, rowIndex) =>
        row.map((cell, colIndex) => {
          const isSelected =
            selectedCell?.row === rowIndex && selectedCell?.col === colIndex

          const isHighlighted =
            !isSelected && highlightedCells.has(`${rowIndex}-${colIndex}`)

          const isSameValue =
            !disableSameValueHighlight &&
            selectedCell &&
            !isSelected &&
            cell.value !== null &&
            grid[selectedCell.row][selectedCell.col].value === cell.value

          const isDragOver =
            dragOverCell?.row === rowIndex && dragOverCell?.col === colIndex

          let className = 'sudoku-cell'
          if (cell.given) className += ' given'
          if (isDragOver) className += ' drag-over'
          else if (isSelected) className += ' selected'
          else if (isSameValue) className += ' same-value'
          else if (isHighlighted) className += ' highlighted'

          if (rowIndex % 3 === 0) className += ' box-top'
          if (colIndex % 3 === 0) className += ' box-left'
          if (rowIndex === 8) className += ' box-bottom'
          if (colIndex === 8) className += ' box-right'

          return (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={className}
              onClick={() => onCellSelect(rowIndex, colIndex)}
              onDragOver={onNumberDrop ? (e) => handleDragOver(e, rowIndex, colIndex) : undefined}
              onDragLeave={onNumberDrop ? handleDragLeave : undefined}
              onDrop={onNumberDrop ? (e) => handleDrop(e, rowIndex, colIndex) : undefined}
            >
              {cell.value || ''}
            </div>
          )
        })
      )}
    </div>
  )
})

export default SudokuGrid
