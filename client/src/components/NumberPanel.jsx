import { memo } from 'react'
import './NumberPanel.css'

const NumberPanel = memo(function NumberPanel({ onErase }) {
  function handleDragStart(e, num) {
    e.dataTransfer.setData('text/plain', String(num))
    e.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <div className="number-panel">
      <p className="number-panel-label">Numbers</p>
      <div className="number-grid">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <div
            key={num}
            className="number-btn"
            draggable
            onDragStart={(e) => handleDragStart(e, num)}
          >
            {num}
          </div>
        ))}
      </div>
      <button className="erase-btn" onClick={onErase}>
        Erase
      </button>
    </div>
  )
})

export default NumberPanel
