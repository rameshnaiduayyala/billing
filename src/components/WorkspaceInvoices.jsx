import React, { useMemo, useState } from 'react'
import Icon from './Icon'
import { lineAmount } from '../calculations'
import { createNewInvoice, deleteInvoice, duplicateInvoice, listInvoices, saveInvoice } from '../saasStore'

const moneyFmt = (n) => `₹${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function invoiceTotal(inv) {
  const subtotal = (inv.items || []).reduce((sum, row) => sum + lineAmount(row, inv.columns || [], inv.calculationMode), 0)
  const charges = (inv.charges || []).reduce((sum, c) => sum + Number(c.amount || 0), 0)
  const advances = (inv.advances || []).reduce((sum, a) => sum + Number(a.amount || 0), 0)
  const taxable = subtotal + charges
  const tax = inv.taxEnabled ? taxable * (Number.parseFloat(inv.taxRate || 0) / 100) : 0
  return taxable + tax - Number(inv.discount || 0) - advances
}

export default function WorkspaceInvoices({
  user,
  workspace,
  onOpenInvoice,
  onPreviewInvoice,
  onOpenSettings,
  onBackToSuperAdmin,
  onLogout,
}) {
  const [invoices, setInvoices] = useState(() => listInvoices(workspace.id))
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return invoices
    return invoices.filter(
      (inv) =>
        (inv.meta?.number || '').toLowerCase().includes(q) ||
        (inv.client?.name || '').toLowerCase().includes(q)
    )
  }, [invoices, search])

  const handleNew = () => {
    const created = createNewInvoice(workspace.id)
    setInvoices(listInvoices(workspace.id))
    onOpenInvoice(created.id)
  }

  const handleDuplicate = (invoiceId) => {
    duplicateInvoice(workspace.id, invoiceId)
    setInvoices(listInvoices(workspace.id))
  }

  const handleDelete = (invoiceId) => {
    deleteInvoice(workspace.id, invoiceId)
    setInvoices(listInvoices(workspace.id))
  }

  const handleStatusChange = (inv, nextStatus) => {
    saveInvoice(workspace.id, { ...inv, status: nextStatus })
    setInvoices(listInvoices(workspace.id))
  }

  return (
    <div className="min-h-screen bg-[#eef5ec] text-ink">
      {user.role === 'super_admin' && (
        <div className="impersonation-bar">
          <span>
            <Icon name="shield" size={14} /> Viewing <strong>{workspace.name}</strong> as Super Admin
          </span>
          <button onClick={onBackToSuperAdmin}>
            <Icon name="arrowLeft" size={14} /> Back to Super Admin
          </button>
        </div>
      )}

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="leaf" size={20} />
          </span>
          <span>Invoice Generator</span>
          <span className="role-pill">{workspace.name}</span>
        </div>
        <div className="top-actions">
          <button className="icon-button" aria-label="Business settings" title="Business settings" onClick={onOpenSettings}>
            <Icon name="settings" size={18} />
          </button>
          <button className="icon-button" aria-label="Sign out" title={`Sign out (${user.email})`} onClick={onLogout}>
            <Icon name="logOut" size={17} />
          </button>
          <button className="print-button" onClick={handleNew}>
            <Icon name="plus" size={16} /> New Invoice
          </button>
        </div>
      </header>

      <main className="saas-shell">
        <div className="page-intro">
          <div>
            <p className="eyebrow">WORKSPACE BILLING</p>
            <h1>Invoices</h1>
            <p className="muted">Create, edit, and export PDF invoices for {workspace.name}.</p>
          </div>
        </div>

        <section className="editor-card saas-table-card">
          <div className="saas-toolbar">
            <div className="saas-search">
              <Icon name="search" size={15} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by invoice # or client name..."
              />
            </div>
            <span className="saas-count">{filtered.length} invoice{filtered.length === 1 ? '' : 's'}</span>
          </div>

          <div className="saas-table-wrap">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Issue Date</th>
                  <th>Status</th>
                  <th className="num">Amount</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="saas-empty">
                      No invoices yet. Click <strong>New Invoice</strong> to create your first one.
                    </td>
                  </tr>
                ) : (
                  filtered.map((inv) => (
                    <tr key={inv.id}>
                      <td>
                        <button className="inv-link" onClick={() => onOpenInvoice(inv.id)}>
                          {inv.meta?.number || 'Untitled'}
                        </button>
                      </td>
                      <td>
                        <div className="ws-cell">
                          <strong>{inv.client?.name || 'No client'}</strong>
                          <small>{inv.client?.email || '—'}</small>
                        </div>
                      </td>
                      <td>{inv.meta?.date || '—'}</td>
                      <td>
                        <select
                          className={`status-select ${inv.status || 'draft'}`}
                          value={inv.status || 'draft'}
                          onChange={(e) => handleStatusChange(inv, e.target.value)}
                          aria-label="Invoice status"
                        >
                          <option value="draft">Draft</option>
                          <option value="issued">Issued</option>
                          <option value="paid">Paid</option>
                        </select>
                      </td>
                      <td className="num"><strong>{moneyFmt(invoiceTotal({ ...inv, taxRate: workspace.business?.tax }))}</strong></td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <button className="action-btn primary" onClick={() => onOpenInvoice(inv.id)}>Edit</button>
                          <button className="action-btn subtle" onClick={() => onPreviewInvoice(inv.id)}>Preview</button>
                          <button className="action-btn icon-only" onClick={() => handleDuplicate(inv.id)} title="Duplicate">
                            <Icon name="copy" size={14} />
                          </button>
                          <button className="action-btn danger icon-only" onClick={() => handleDelete(inv.id)} title="Delete">
                            <Icon name="trash" size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  )
}
