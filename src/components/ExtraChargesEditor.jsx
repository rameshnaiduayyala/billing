import React from 'react'
import Icon from './Icon'

export default function ExtraChargesEditor({ charges, onUpdate, onAdd, onDelete, money }) {
  return <div className="extra-charges-editor"><div className="extra-charge-list">{charges.map((charge) => <div className="extra-charge-row" key={charge.id}><input value={charge.label} onChange={(e) => onUpdate(charge.id, 'label', e.target.value)} placeholder="e.g. Transport charges" /><div className="charge-amount"><span>₹</span><input type="number" min="0" value={charge.amount} onChange={(e) => onUpdate(charge.id, 'amount', e.target.value)} /></div><strong>{money(charge.amount)}</strong><button className="delete-button" onClick={() => onDelete(charge.id)} aria-label={`Remove ${charge.label}`}><Icon name="trash" size={15} /></button></div>)}</div><button className="add-item" onClick={onAdd}><Icon name="plus" size={16} /> Add extra charge</button></div>
}
