import React from 'react'
import Field from './Field'
import ToggleOption from './ToggleOption'

export default function InvoiceOptionsEditor({ options, update }) {
  return <div className="invoice-options-editor"><div className="option-toggles"><ToggleOption checked={options.showBank} onChange={update('showBank')}>Show bank details</ToggleOption><ToggleOption checked={options.showSignature} onChange={update('showSignature')}>Show signature block</ToggleOption><ToggleOption checked={options.showStamp} onChange={update('showStamp')}>Show stamp</ToggleOption></div>{options.showBank && <div className="form-grid option-fields"><Field label="Bank name" value={options.bankName} onChange={update('bankName')} /><Field label="Account number" value={options.accountNumber} onChange={update('accountNumber')} /><Field label="IFSC" value={options.ifsc} onChange={update('ifsc')} /><Field label="Branch" value={options.branch} onChange={update('branch')} /></div>}<Field label="Terms & conditions" value={options.terms} onChange={update('terms')} className="notes-field" /></div>
}
