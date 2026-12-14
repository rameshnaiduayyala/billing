import React from 'react'
import Icon from '../Icon'

export default function KpiGrid({ items = [], columns = 4 }) {
  return (
    <div className={`saas-kpis ${columns === 4 ? 'four-col' : ''}`}>
      {items.map((item) => (
        <div className="kpi-card" key={item.label}>
          <span className={`kpi-icon ${item.warn ? 'warn' : ''}`}>
            <Icon name={item.icon} size={18} />
          </span>
          <div>
            <small>{item.label}</small>
            <strong>{item.value}</strong>
          </div>
        </div>
      ))}
    </div>
  )
}
