import React from 'react'
import { invoiceTemplates } from '../templates'

export default function TemplatePicker({ value, onChange }) {
  return <div className="template-picker"><div><strong>Invoice template</strong><small>Choose a style for your PDF</small></div><div className="template-options">{invoiceTemplates.map((template) => <button key={template.id} className={value === template.id ? 'selected' : ''} onClick={() => onChange(template.id)} aria-label={`Use ${template.name} template`}><span style={{ backgroundColor: template.color }} /><small>{template.name}</small></button>)}</div></div>
}
