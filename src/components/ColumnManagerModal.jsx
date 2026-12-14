import React, { useState } from 'react'
import Icon from './Icon'

const locked = ['item', 'tax']

export default function ColumnManagerModal({ columns, taxEnabled = false, onSave, onClose }) {
  const [draft, setDraft] = useState(columns.map((column) => ({ ...column })))
  const [draftTaxEnabled, setDraftTaxEnabled] = useState(taxEnabled)
  const update = (id, key, value) => setDraft((old) => old.map((column) => column.id === id ? { ...column, [key]: value } : column))
  const add = () => setDraft((old) => [...old, { id: `custom-${Date.now()}-${old.length}`, label: 'New column', type: 'text', width: 'medium' }])
  const remove = (id) => setDraft((old) => old.filter((column) => column.id !== id))
  const save = () => onSave(draft.filter((column) => column.label.trim()).map((column) => ({ ...column, width: column.id === 'item' || column.type === 'text' ? 'wide' : column.id === 'qty' || column.type === 'number' ? 'small' : 'medium' })), draftTaxEnabled)

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="column-modal" role="dialog" aria-modal="true" aria-labelledby="columns-title">
      <div className="modal-header"><div><p className="eyebrow">LINE ITEM DESIGNER</p><h2 id="columns-title">Manage columns</h2><p>Customize what appears in your nursery invoice table.</p></div><button className="modal-close" onClick={onClose} aria-label="Close column manager"><Icon name="x" size={16} /></button></div>
      <div className="column-modal-body"><div className="column-list-head"><span>Column name</span><span>Field type</span><span /></div>{draft.map((column) => <div className="column-manager-row" key={column.id}><div className="column-label-input"><span className="drag-dots"><Icon name="grip" size={15} /></span><input value={column.label} onChange={(e) => update(column.id, 'label', e.target.value)} aria-label={`Name for ${column.label}`} /></div><select value={column.type} onChange={(e) => update(column.id, 'type', e.target.value)}><option value="text">Text</option><option value="number">Number</option><option value="calculation">Calculation (8 × 650)</option></select><button className={locked.includes(column.id) || draft.length <= 1 ? 'manager-delete disabled' : 'manager-delete'} onClick={() => remove(column.id)} disabled={locked.includes(column.id) || draft.length <= 1} aria-label={`Remove ${column.label}`}><Icon name="trash" size={15} /></button></div>)}<button className="add-column-row" onClick={add}><Icon name="plus" size={16} /> Add another column</button><label className="tax-toggle"><input type="checkbox" checked={draftTaxEnabled} onChange={(e) => setDraftTaxEnabled(e.target.checked)} /><span><strong>Apply tax to this invoice</strong><small>Enable only when this invoice requires tax</small></span></label><p className="column-note"><strong>Friendly calculation:</strong> Use 8 × 650, 8 x 650, or 8*650. The result appears below the cell as you type.</p></div>
      <div className="modal-footer"><span>{draft.length} columns configured</span><div className="modal-actions"><button className="modal-cancel" onClick={onClose}>Cancel</button><button className="modal-done" onClick={save}>Save columns</button></div></div>
    </section>
  </div>
}
