import React from 'react'

export default function ToggleOption({ checked, onChange, children }) {
  return <label className="option-toggle"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span className="toggle-track"><i /></span><span>{children}</span></label>
}
