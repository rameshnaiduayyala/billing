import React, { useState } from 'react'
import Icon from './Icon'
import { evaluateExpression, lineAmount } from '../calculations'

export default function LineItemsEditor({
  columns,
  items,
  subtotal,
  discount,
  calculationMode,
  taxRate,
  onCalculationMode,
  onDiscount,
  onAddItem,
  onRenameColumn,
  onRemoveColumn,
  onUpdateItem,
  onReorderItems,
  onDeleteItem,
  money,
  showAdjustments = true,
}) {
  const [draggedId, setDraggedId] = useState(null)
  const [overId, setOverId] = useState(null)

  const gridTemplate = `26px ${columns
    .map((column) =>
      column.width === 'small'
        ? '58px'
        : column.width === 'medium'
          ? 'minmax(105px, 0.75fr)'
          : 'minmax(175px, 1.6fr)'
    )
    .join(' ')} 105px 58px`

  return (
    <>
      <div className="item-editor-table">
        <div className="item-editor-head" style={{ gridTemplateColumns: gridTemplate }}>
          <div />
          {columns.map((col) => (
            <div key={col.id} className={col.width}>
              <button className="column-name" onClick={() => onRenameColumn(col)}>
                {col.label}
              </button>
              <button
                onClick={() => onRemoveColumn(col.id)}
                aria-label={`Remove ${col.label}`}
                className={['item', 'tax'].includes(col.id) || columns.length <= 1 ? 'invisible' : ''}
              >
                <Icon name="x" size={13} />
              </button>
            </div>
          ))}
          <div className="amount-head">Amount</div>
          <div className="row-item-actions">
            <button
              type="button"
              className="row-insert-button"
              onClick={() => onAddItem('__first__')}
              title="Insert row at top (before first row)"
              aria-label="Insert row at top"
            >
              <Icon name="plus" size={14} />
            </button>
          </div>
        </div>
        {items.map((row) => (
          <div
            className={`item-editor-row ${draggedId === row.id ? 'dragging' : ''} ${overId === row.id && draggedId !== row.id ? 'drag-over' : ''}`}
            style={{ gridTemplateColumns: gridTemplate }}
            key={row.id}
            onDragOver={(e) => {
              if (!draggedId) return
              e.preventDefault()
              if (overId !== row.id) setOverId(row.id)
            }}
            onDrop={(e) => {
              e.preventDefault()
              if (draggedId && draggedId !== row.id) {
                onReorderItems?.(draggedId, row.id)
              }
              setDraggedId(null)
              setOverId(null)
            }}
          >
            <span
              className="row-drag-handle"
              draggable
              title="Drag to reorder row"
              aria-label="Drag to reorder row"
              onDragStart={(e) => {
                setDraggedId(row.id)
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData('text/plain', String(row.id))
              }}
              onDragEnd={() => {
                setDraggedId(null)
                setOverId(null)
              }}
            >
              <Icon name="grip" size={14} />
            </span>
            {columns.map((col) => (
              <div key={col.id} className={`${col.width} ${col.type === 'calculation' ? 'calculation-cell' : ''}`}>
                {col.type === 'tax' ? (
                  <span className="computed-cell">
                    {money(lineAmount(row, columns, calculationMode) * (Number.parseFloat(taxRate || 0) / 100))}
                  </span>
                ) : col.type === 'calculation' ? (
                  <>
                    <input
                      value={row[col.id] ?? ''}
                      type="text"
                      placeholder="8 × 650"
                      onChange={(e) => onUpdateItem(row.id, col.id, e.target.value)}
                    />
                    <small>{row[col.id] ? `= ${money(evaluateExpression(row[col.id]))}` : 'Enter quantity × rate'}</small>
                  </>
                ) : (
                  <input
                    value={row[col.id] ?? ''}
                    type={col.type === 'number' ? 'number' : 'text'}
                    onChange={(e) => onUpdateItem(row.id, col.id, e.target.value)}
                  />
                )}
              </div>
            ))}
            {calculationMode === 'manual' ? (
              <input
                className="amount-input"
                type="number"
                min="0"
                value={row.amount ?? 0}
                onChange={(e) => onUpdateItem(row.id, 'amount', e.target.value)}
                aria-label="Manual line amount"
              />
            ) : (
              <strong>{money(lineAmount(row, columns, calculationMode))}</strong>
            )}
            <div className="row-item-actions">
              <button
                type="button"
                className="row-insert-button"
                onClick={() => onAddItem(row.id)}
                title="Insert row below"
                aria-label="Insert row below"
              >
                <Icon name="plus" size={14} />
              </button>
              <button
                type="button"
                className="delete-button"
                onClick={() => onDeleteItem(row.id)}
                title="Delete row"
                aria-label="Delete row"
              >
                <Icon name="trash" size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <button className="add-item" onClick={() => onAddItem()}>
        <Icon name="plus" size={16} /> Add line item
      </button>
      {showAdjustments && (
        <div className="adjustments">
          <label className="field calculation-field">
            <span>Amount calculation</span>
            <select value={calculationMode} onChange={(e) => onCalculationMode(e.target.value)}>
              <option value="automatic">Automatic pairs</option>
              <option value="manual">Manual amounts</option>
            </select>
          </label>
          <label className="field">
            <span>Discount</span>
            <input type="number" min="0" value={discount} onChange={(e) => onDiscount(e.target.value)} />
          </label>
          <div className="mini-total">
            <span>Subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>
        </div>
      )}
    </>
  )
}
