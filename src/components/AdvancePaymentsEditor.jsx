import React from 'react'
import Icon from './Icon'

export default function AdvancePaymentsEditor({ advances, onUpdate, onAdd, onDelete, money }) {
  return <div className="advance-editor"><div className="advance-list">{advances.map((advance) => <div className="advance-row" key={advance.id}><input type="date" value={advance.date} onChange={(e) => onUpdate(advance.id, 'date', e.target.value)} aria-label="Advance payment date" /><input value={advance.details} onChange={(e) => onUpdate(advance.id, 'details', e.target.value)} placeholder="e.g. Booking advance" aria-label="Advance payment details" /><div className="charge-amount"><span>₹</span><input type="number" min="0" value={advance.amount} onChange={(e) => onUpdate(advance.id, 'amount', e.target.value)} /></div><strong>−{money(advance.amount)}</strong><button className="delete-button" onClick={() => onDelete(advance.id)} aria-label="Remove advance payment"><Icon name="trash" size={15} /></button></div>)}</div><button className="add-item" onClick={onAdd}><Icon name="plus" size={16} /> Add advance payment</button></div>
}
