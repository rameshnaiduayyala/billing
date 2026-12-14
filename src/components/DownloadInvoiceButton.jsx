import React, { useState } from 'react'
import Icon from './Icon'
import { exportInvoicePdf } from '../pdfExport'

export default function DownloadInvoiceButton({ number }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function download() {
    setBusy(true)
    setError('')
    try {
      await exportInvoicePdf('invoice-preview', `${number || 'invoice'}.pdf`)
    } catch {
      setError('PDF export failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return <div>
    <button className="print-button" disabled={busy} onClick={download}>
      <Icon name="download" size={16} />{busy ? 'Preparing PDF…' : 'Download PDF'}
    </button>
    {error && <small role="alert">{error}</small>}
  </div>
}
