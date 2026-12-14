import React from 'react'
import Icon from '../Icon'

export default function SearchToolbar({ value, onChange, placeholder = 'Search…', rightSlot }) {
  return (
    <div className="saas-toolbar">
      <div className="saas-search">
        <Icon name="search" size={15} />
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      </div>
      {rightSlot}
    </div>
  )
}
