import React from 'react'
import Icon from './Icon'

export default function Field({ label, value, onChange, placeholder, type = 'text', multiline = false, rows = 3, className = '', children }) {
  return <label className={`field ${className}`}>
    <span>{label}</span>
    {children || (multiline ? <textarea rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /> : <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />)}
  </label>
}

export function SelectField({ label, value, onChange, children }) {
  return <Field label={label}>
    <select value={value} onChange={(e) => onChange(e.target.value)}>{children}</select><Icon name="chevron" size={14} />
  </Field>
}
