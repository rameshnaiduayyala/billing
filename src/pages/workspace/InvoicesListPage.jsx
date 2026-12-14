import React, { useMemo, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import SearchToolbar from '../../components/ui/SearchToolbar'
import Icon from '../../components/Icon'
import SendEmailModal from '../../components/SendEmailModal'
import { invoiceTotal } from './WorkspaceLayout'
import {
  deleteInvoice,
  duplicateInvoice,
  listInvoices,
  recordInvoiceEmailSent,
  updateInvoiceStatus,
} from '../../saasStore'

const moneyFmt = (n) => `₹${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function InvoicesListPage() {
  const navigate = useNavigate()
  const { workspace, invoices, setInvoices, loading, refreshAll, setLimitError } = useOutletContext()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [copiedId, setCopiedId] = useState(null)
  const [emailTarget, setEmailTarget] = useState(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && (inv.status || 'draft') !== statusFilter) return false
      if (!q) return true
      return (
        (inv.meta?.number || '').toLowerCase().includes(q) ||
        (inv.client?.name || '').toLowerCase().includes(q)
      )
    })
  }, [invoices, search, statusFilter])

  const handleDuplicate = async (invoiceId) => {
    const res = await duplicateInvoice(workspace.id, invoiceId)
    if (res.error) {
      setLimitError(res.error)
      return
    }
    setLimitError('')
    await refreshAll()
  }

  const handleDelete = async (invoiceId) => {
    await deleteInvoice(workspace.id, invoiceId)
    await refreshAll()
    setLimitError('')
  }

  const handleStatusChange = async (inv, nextStatus) => {
    setInvoices(await updateInvoiceStatus(workspace.id, inv.id, nextStatus))
  }

  const handleCopyPublicLink = (inv) => {
    navigator.clipboard?.writeText(`${window.location.origin}/public/invoice/${inv.publicId}`)
    setCopiedId(inv.id)
    window.setTimeout(() => setCopiedId((prev) => (prev === inv.id ? null : prev)), 2000)
  }

  return (
    <>
      <section className="editor-card saas-table-card">
        <SearchToolbar
          value={search}
          onChange={setSearch}
          placeholder="Search by invoice # or client name..."
          rightSlot={
            <div className="filter-pills">
              {['all', 'draft', 'saved', 'sent', 'paid', 'cancelled'].map((st) => (
                <button key={st} className={statusFilter === st ? 'active' : ''} onClick={() => setStatusFilter(st)}>
                  {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
                </button>
              ))}
            </div>
          }
        />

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
              {loading ? (
                <tr><td colSpan="6" className="saas-empty">Loading invoices from Supabase…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="6" className="saas-empty">No invoices match your filter.</td></tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <button className="inv-link" onClick={() => navigate(`/w/${workspace.id}/invoices/${inv.id}`)}>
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
                        className={`status-select ${inv.status === 'sent' ? 'issued' : inv.status || 'draft'}`}
                        value={inv.status || 'draft'}
                        onChange={(e) => handleStatusChange(inv, e.target.value)}
                        aria-label="Invoice status"
                      >
                        <option value="draft">Draft</option>
                        <option value="saved">Saved</option>
                        <option value="sent">Sent</option>
                        <option value="paid">Paid</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="num"><strong>{moneyFmt(invoiceTotal(inv, workspace.business?.tax))}</strong></td>
                    <td className="actions-col">
                      <div className="row-actions">
                        <button className="action-btn primary" onClick={() => navigate(`/w/${workspace.id}/invoices/${inv.id}`)}>Edit</button>
                        <button className="action-btn subtle" onClick={() => navigate(`/w/${workspace.id}/invoices/${inv.id}/preview`)}>Preview</button>
                        <button className="action-btn icon-only" onClick={() => handleCopyPublicLink(inv)} title="Copy public invoice link">
                          <Icon name={copiedId === inv.id ? 'checkCircle' : 'share'} size={14} />
                        </button>
                        <button className="action-btn icon-only" onClick={() => setEmailTarget(inv)} title="Send invoice by email">
                          <Icon name="send" size={14} />
                        </button>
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

      {emailTarget && (
        <SendEmailModal
          invoice={emailTarget}
          business={workspace.business}
          onSend={async () => {
            await recordInvoiceEmailSent(workspace.id, emailTarget.id)
            setInvoices(await listInvoices(workspace.id))
          }}
          onClose={() => setEmailTarget(null)}
        />
      )}
    </>
  )
}
