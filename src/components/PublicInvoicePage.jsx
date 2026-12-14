import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import html2pdf from 'html2pdf.js'
import Icon from './Icon'
import InvoicePreview from './InvoicePreview'
import { lineAmount } from '../calculations'
import { getPublicInvoice } from '../saasStore'

const currencySymbols = { INR: '₹' }
const moneyFor = (currency) => (n) =>
  `${currencySymbols[currency] || '$'}${Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

export default function PublicInvoicePage() {
  const { publicId } = useParams()
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    getPublicInvoice(publicId).then((res) => {
      if (active) {
        setRecord(res)
        setLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [publicId])

  if (loading) {
    return (
      <div className="login-page">
        <div className="login-card" style={{ textAlign: 'center' }}>
          <p className="muted">Loading invoice from Supabase…</p>
        </div>
      </div>
    )
  }

  if (!record) {
    return (
      <div className="login-page">
        <div className="login-card" style={{ textAlign: 'center' }}>
          <div className="login-brand" style={{ justifyContent: 'center' }}>
            <span className="brand-mark"><Icon name="leaf" size={20} /></span>
          </div>
          <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>Invoice not found</h1>
          <p className="muted">This public invoice link may have been removed or is invalid.</p>
        </div>
      </div>
    )
  }

  const { workspace, invoice } = record
  const business = workspace.business || {}
  const { client, meta, columns, items, discount, calculationMode, charges, taxEnabled, advances, notes, options, template } = invoice
  const money = moneyFor(meta.currency)
  const subtotal = items.reduce((sum, row) => sum + lineAmount(row, columns, calculationMode), 0)
  const chargesTotal = charges.reduce((sum, charge) => sum + Number(charge.amount || 0), 0)
  const advancesTotal = advances.reduce((sum, advance) => sum + Number(advance.amount || 0), 0)
  const taxableSubtotal = subtotal + chargesTotal
  const tax = taxEnabled ? taxableSubtotal * (Number.parseFloat(business.tax || 0) / 100) : 0
  const grandTotal = taxableSubtotal + tax - Number(discount || 0)
  const total = grandTotal - advancesTotal

  const downloadPdf = () => {
    const el = document.getElementById('invoice-preview')
    if (!el) return
    html2pdf()
      .set({
        margin: 0,
        filename: `${meta.number || 'invoice'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      })
      .from(el)
      .save()
  }

  return (
    <div className="min-h-screen bg-[#eef5ec] text-ink">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Icon name="leaf" size={20} /></span>
          <span>{business.name || workspace.name}</span>
          <span className="role-pill">Public Invoice</span>
        </div>
        <div className="top-actions">
          <span className={`status-pill ${invoice.status === 'paid' ? 'active' : ''}`}>
            {(invoice.status || 'draft').toUpperCase()}
          </span>
          <button className="print-button" onClick={downloadPdf}>
            <Icon name="download" size={16} /> Download PDF
          </button>
        </div>
      </header>
      <main className="app-shell preview-mode">
        <aside className="preview-column">
          <div className="preview-label">
            <span>SHARED INVOICE</span>
            <span>{meta.number} · {meta.currency}</span>
          </div>
          <InvoicePreview
            business={business}
            client={client}
            meta={meta}
            columns={columns}
            items={items}
            logo={workspace.logo}
            charges={charges}
            advances={advances}
            notes={notes}
            options={options}
            subtotal={subtotal}
            chargesTotal={chargesTotal}
            advancesTotal={advancesTotal}
            grandTotal={grandTotal}
            tax={tax}
            taxEnabled={taxEnabled}
            discount={discount}
            total={total}
            money={money}
            calculationMode={calculationMode}
            template={template}
          />
        </aside>
      </main>
    </div>
  )
}
