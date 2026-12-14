import React from 'react'
import Icon from './Icon'
import { evaluateExpression, lineAmount } from '../calculations'

export default function LineItemsEditor({ columns, items, subtotal, discount, calculationMode, taxRate, onCalculationMode, onDiscount, onAddItem, onAddColumn, onRenameColumn, onRemoveColumn, onUpdateItem, onDeleteItem, money }) {
  const gridTemplate = `${columns.map((column) => column.width === 'small' ? '58px' : column.width === 'medium' ? 'minmax(105px, 0.75fr)' : 'minmax(175px, 1.6fr)').join(' ')} 105px 30px`
  return <>
    <div className="item-editor-table">
      <div className="item-editor-head" style={{ gridTemplateColumns: gridTemplate }}>{columns.map((col) => <div key={col.id} className={col.width}><button className="column-name" onClick={() => onRenameColumn(col)}>{col.label}</button><button onClick={() => onRemoveColumn(col.id)} aria-label={`Remove ${col.label}`} className={['item', 'tax'].includes(col.id) || columns.length <= 1 ? 'invisible' : ''}><Icon name="x" size={13} /></button></div>)}<div className="amount-head">Amount</div><div /></div>
      {items.map((row) => <div className="item-editor-row" style={{ gridTemplateColumns: gridTemplate }} key={row.id}>{columns.map((col) => <div key={col.id} className={`${col.width} ${col.type === 'calculation' ? 'calculation-cell' : ''}`}>{col.type === 'tax' ? <span className="computed-cell">{money(lineAmount(row, columns, calculationMode) * (Number.parseFloat(taxRate || 0) / 100))}</span> : col.type === 'calculation' ? <><input value={row[col.id] ?? ''} type="text" placeholder="8 × 650" onChange={(e) => onUpdateItem(row.id, col.id, e.target.value)} /><small>{row[col.id] ? `= ${money(evaluateExpression(row[col.id]))}` : 'Enter quantity × rate'}</small></> : <input value={row[col.id] ?? ''} type={col.type === 'number' ? 'number' : 'text'} onChange={(e) => onUpdateItem(row.id, col.id, e.target.value)} />}</div>)}{calculationMode === 'manual' ? <input className="amount-input" type="number" min="0" value={row.amount ?? 0} onChange={(e) => onUpdateItem(row.id, 'amount', e.target.value)} aria-label="Manual line amount" /> : <strong>{money(lineAmount(row, columns, calculationMode))}</strong>}<button className="delete-button" onClick={() => onDeleteItem(row.id)}><Icon name="trash" size={15} /></button></div>)}
    </div>
    <button className="add-item" onClick={onAddItem}><Icon name="plus" size={16} /> Add line item</button>
    <div className="adjustments"><label className="field calculation-field"><span>Amount calculation</span><select value={calculationMode} onChange={(e) => onCalculationMode(e.target.value)}><option value="automatic">Automatic pairs</option><option value="manual">Manual amounts</option></select></label><label className="field"><span>Discount</span><input type="number" min="0" value={discount} onChange={(e) => onDiscount(e.target.value)} /></label><div className="mini-total"><span>Subtotal</span><strong>{money(subtotal)}</strong></div></div>
  </>
}
