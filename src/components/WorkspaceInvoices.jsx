import React, { useEffect, useMemo, useState } from 'react'
import Icon from './Icon'
import Field from './Field'
import SendEmailModal from './SendEmailModal'
import { lineAmount } from '../calculations'
import {
  PLAN_LIMITS,
  deleteClient,
  deleteInvoice,
  duplicateInvoice,
  getBillingPlans,
  getWorkspaceUsage,
  listClients,
  listInvoices,
  listMembers,
  recordInvoiceEmailSent,
  removeMember,
  saveClient,
  updateInvoiceStatus,
  updateMemberRole,
  updateWorkspacePlan,
} from '../saasStore'

const moneyFmt = (n) => `₹${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function invoiceTotal(inv, taxRate) {
  const subtotal = (inv.items || []).reduce((sum, row) => sum + lineAmount(row, inv.columns || [], inv.calculationMode), 0)
  const charges = (inv.charges || []).reduce((sum, c) => sum + Number(c.amount || 0), 0)
  const advances = (inv.advances || []).reduce((sum, a) => sum + Number(a.amount || 0), 0)
  const taxable = subtotal + charges
  const tax = inv.taxEnabled ? taxable * (Number.parseFloat(taxRate || 0) / 100) : 0
  return Math.max(0, taxable + tax - Number(inv.discount || 0) - advances)
}

export default function WorkspaceInvoices({
  user,
  workspace: initialWorkspace,
  onWorkspaceUpdate,
  onOpenInvoice,
  onPreviewInvoice,
  onOpenSettings,
  onBackToSuperAdmin,
  onLogout,
}) {
  const [workspace, setWorkspace] = useState(initialWorkspace)
  const [section, setSection] = useState('invoices')
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [members, setMembers] = useState([])
  const [plans, setPlans] = useState(Object.values(PLAN_LIMITS))
  const [usage, setUsage] = useState({
    plan: PLAN_LIMITS[initialWorkspace?.plan || 'free'] || PLAN_LIMITS.free,
    invoicesCount: 0,
    clientsCount: 0,
    membersCount: 0,
    canCreateInvoice: true,
    canAddClient: true,
    canAddMember: true,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [limitError, setLimitError] = useState('')
  const [copiedId, setCopiedId] = useState(null)
  const [emailTarget, setEmailTarget] = useState(null)

  const [clientModal, setClientModal] = useState(null)
  const [clientError, setClientError] = useState('')

  const refreshAll = async () => {
    setLoading(true)
    const [invList, cliList, memList, usg, planList] = await Promise.all([
      listInvoices(workspace.id),
      listClients(workspace.id),
      listMembers(workspace.id),
      getWorkspaceUsage(workspace.id),
      getBillingPlans(),
    ])
    setInvoices(invList)
    setClients(cliList)
    setMembers(memList)
    setUsage(usg)
    if (planList?.length) setPlans(planList)
    setLoading(false)
  }

  useEffect(() => {
    setWorkspace(initialWorkspace)
  }, [initialWorkspace])

  useEffect(() => {
    refreshAll()
  }, [workspace.id])

  const totals = useMemo(() => {
    let billed = 0
    let paid = 0
    let outstanding = 0
    for (const inv of invoices) {
      if (inv.status === 'cancelled') continue
      const amt = invoiceTotal(inv, workspace.business?.tax)
      billed += amt
      if (inv.status === 'paid') paid += amt
      else outstanding += amt
    }
    return { billed, paid, outstanding }
  }, [invoices, workspace.business?.tax])

  const filteredInvoices = useMemo(() => {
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

  const handleNewInvoice = () => {
    if (!usage.canCreateInvoice) {
      setLimitError(`Invoice limit reached (${usage.plan.maxInvoices}) on ${usage.plan.name}. Upgrade your plan to create more.`)
      return
    }
    setLimitError('')
    onOpenInvoice('new')
  }

  const handleDuplicate = async (invoiceId) => {
    const res = await duplicateInvoice(workspace.id, invoiceId)
    if (res.error) {
      setLimitError(res.error)
      return
    }
    setLimitError('')
    await refreshAll()
  }

  const handleDeleteInvoice = async (invoiceId) => {
    const next = await deleteInvoice(workspace.id, invoiceId)
    setInvoices(next)
    setUsage(await getWorkspaceUsage(workspace.id))
    setLimitError('')
  }

  const handleStatusChange = async (inv, nextStatus) => {
    const next = await updateInvoiceStatus(workspace.id, inv.id, nextStatus)
    setInvoices(next)
  }

  const handleCopyPublicLink = (inv) => {
    const url = `${window.location.origin}/public/invoice/${inv.publicId}`
    navigator.clipboard?.writeText(url)
    setCopiedId(inv.id)
    window.setTimeout(() => setCopiedId((prev) => (prev === inv.id ? null : prev)), 2000)
  }

  const handleSaveClient = async (e) => {
    e.preventDefault()
    if (!clientModal.name.trim()) {
      setClientError('Client name is required.')
      return
    }
    const res = await saveClient(workspace.id, clientModal)
    if (res.error) {
      setClientError(res.error)
      return
    }
    setClients(res.clients)
    setUsage(await getWorkspaceUsage(workspace.id))
    setClientError('')
    setClientModal(null)
  }

  const handleDeleteClient = async (clientId) => {
    setClients(await deleteClient(workspace.id, clientId))
    setUsage(await getWorkspaceUsage(workspace.id))
  }

  const handleSwitchPlan = async (planId) => {
    const updated = await updateWorkspacePlan(workspace.id, planId)
    if (updated) {
      setWorkspace(updated)
      onWorkspaceUpdate?.(updated)
      setUsage(await getWorkspaceUsage(workspace.id))
      setLimitError('')
    }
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
          <span className="brand-mark"><Icon name="leaf" size={20} /></span>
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
          <button className="print-button" onClick={handleNewInvoice}>
            <Icon name="plus" size={16} /> New Invoice
          </button>
        </div>
      </header>

      <main className="saas-shell">
        <div className="page-intro">
          <div>
            <p className="eyebrow">WORKSPACE DASHBOARD</p>
            <h1>{workspace.name}</h1>
            <p className="muted">Live Supabase workspace · Track revenue, clients, team roles, and PDF invoices.</p>
          </div>
          <span className="step-pill">{usage.plan.name}</span>
        </div>

        <div className="saas-kpis four-col">
          <div className="kpi-card">
            <span className="kpi-icon"><Icon name="document" size={18} /></span>
            <div>
              <small>Total Billed</small>
              <strong>{moneyFmt(totals.billed)}</strong>
            </div>
          </div>
          <div className="kpi-card">
            <span className="kpi-icon"><Icon name="checkCircle" size={18} /></span>
            <div>
              <small>Collected (Paid)</small>
              <strong>{moneyFmt(totals.paid)}</strong>
            </div>
          </div>
          <div className="kpi-card">
            <span className="kpi-icon warn"><Icon name="clock" size={18} /></span>
            <div>
              <small>Outstanding Balance</small>
              <strong>{moneyFmt(totals.outstanding)}</strong>
            </div>
          </div>
          <div className="kpi-card">
            <span className="kpi-icon"><Icon name="sparkles" size={18} /></span>
            <div>
              <small>Invoice Quota</small>
              <strong>
                {usage.invoicesCount} / {usage.plan.maxInvoices === Infinity ? '∞' : usage.plan.maxInvoices}
              </strong>
            </div>
          </div>
        </div>

        <div className="saas-subnav">
          <button className={section === 'invoices' ? 'active' : ''} onClick={() => setSection('invoices')}>
            <Icon name="document" size={15} /> Invoices ({invoices.length})
          </button>
          <button className={section === 'clients' ? 'active' : ''} onClick={() => setSection('clients')}>
            <Icon name="building" size={15} /> Clients ({clients.length})
          </button>
          <button className={section === 'team' ? 'active' : ''} onClick={() => setSection('team')}>
            <Icon name="users" size={15} /> Team & Roles ({members.length})
          </button>
          <button className={section === 'plan' ? 'active' : ''} onClick={() => setSection('plan')}>
            <Icon name="creditCard" size={15} /> Plan & Usage
          </button>
        </div>

        {limitError && (
          <div className="limit-banner">
            <span><Icon name="alertCircle" size={15} /> {limitError}</span>
            <button onClick={() => setSection('plan')}>Upgrade Plan</button>
          </div>
        )}

        {section === 'invoices' && (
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
              <div className="filter-pills">
                {['all', 'draft', 'saved', 'sent', 'paid', 'cancelled'].map((st) => (
                  <button
                    key={st}
                    className={statusFilter === st ? 'active' : ''}
                    onClick={() => setStatusFilter(st)}
                  >
                    {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
                  </button>
                ))}
              </div>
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
                  {loading ? (
                    <tr><td colSpan="6" className="saas-empty">Loading invoices from Supabase…</td></tr>
                  ) : filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="saas-empty">No invoices match your filter.</td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => (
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
                            <button className="action-btn primary" onClick={() => onOpenInvoice(inv.id)}>Edit</button>
                            <button className="action-btn subtle" onClick={() => onPreviewInvoice(inv.id)}>Preview</button>
                            <button
                              className="action-btn icon-only"
                              onClick={() => handleCopyPublicLink(inv)}
                              title="Copy public invoice link"
                            >
                              <Icon name={copiedId === inv.id ? 'checkCircle' : 'share'} size={14} />
                            </button>
                            <button
                              className="action-btn icon-only"
                              onClick={() => setEmailTarget(inv)}
                              title="Send invoice by email"
                            >
                              <Icon name="send" size={14} />
                            </button>
                            <button className="action-btn icon-only" onClick={() => handleDuplicate(inv.id)} title="Duplicate">
                              <Icon name="copy" size={14} />
                            </button>
                            <button className="action-btn danger icon-only" onClick={() => handleDeleteInvoice(inv.id)} title="Delete">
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
        )}

        {section === 'clients' && (
          <section className="editor-card saas-table-card">
            <div className="saas-toolbar">
              <span className="saas-count">
                Saved Clients ({clients.length} / {usage.plan.maxClients === Infinity ? '∞' : usage.plan.maxClients})
              </span>
              <button
                className="action-btn primary"
                onClick={() => {
                  setClientError('')
                  setClientModal({ name: '', email: '', address: '' })
                }}
              >
                <Icon name="plus" size={14} /> Add Client
              </button>
            </div>
            <div className="saas-table-wrap">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Client Name</th>
                    <th>Email</th>
                    <th>Address</th>
                    <th className="actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.length === 0 ? (
                    <tr><td colSpan="4" className="saas-empty">No clients added yet.</td></tr>
                  ) : (
                    clients.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.name}</strong></td>
                        <td>{c.email || '—'}</td>
                        <td><small>{c.address || '—'}</small></td>
                        <td className="actions-col">
                          <div className="row-actions">
                            <button className="action-btn subtle" onClick={() => { setClientError(''); setClientModal({ ...c }) }}>Edit</button>
                            <button className="action-btn danger icon-only" onClick={() => handleDeleteClient(c.id)} title="Delete client">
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
        )}

        {section === 'team' && (
          <section className="editor-card saas-table-card">
            <div className="saas-toolbar">
              <span className="saas-count">
                Workspace Members ({members.length} / {usage.plan.maxMembers === Infinity ? '∞' : usage.plan.maxMembers})
              </span>
            </div>
            <div className="saas-table-wrap">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th className="actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td><code>{m.id}</code>{m.id === user.id && <span className="sent-tag">You</span>}</td>
                      <td>
                        <select
                          className="status-select issued"
                          value={m.role}
                          onChange={async (e) => setMembers(await updateMemberRole(workspace.id, m.id, e.target.value))}
                          aria-label="Member role"
                        >
                          <option value="owner">Owner</option>
                          <option value="admin">Admin</option>
                          <option value="member">Member</option>
                        </select>
                      </td>
                      <td>{new Date(m.createdAt).toLocaleDateString()}</td>
                      <td className="actions-col">
                        {members.length > 1 && m.id !== user.id && (
                          <button
                            className="action-btn danger icon-only"
                            onClick={async () => setMembers(await removeMember(workspace.id, m.id))}
                            title="Remove member"
                          >
                            <Icon name="trash" size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {section === 'plan' && (
          <div className="plan-grid">
            {plans.map((p) => {
              const isCurrent = usage.plan.id === p.id
              return (
                <div key={p.id} className={`plan-card ${isCurrent ? 'current' : ''}`}>
                  <div className="plan-head">
                    <strong>{p.name}</strong>
                    <span>{p.price}</span>
                  </div>
                  <ul>
                    {p.features.map((f) => (
                      <li key={f}><Icon name="checkCircle" size={14} /> {f}</li>
                    ))}
                  </ul>
                  <button
                    className={isCurrent ? 'action-btn subtle' : 'action-btn primary'}
                    disabled={isCurrent}
                    onClick={() => handleSwitchPlan(p.id)}
                  >
                    {isCurrent ? 'Current Plan' : `Switch to ${p.name}`}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {clientModal && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setClientModal(null)}>
          <section className="settings-modal" role="dialog" aria-modal="true">
            <div className="modal-header">
              <div>
                <p className="eyebrow">CLIENT DIRECTORY</p>
                <h2>{clientModal.id ? 'Edit Client' : 'Add Client'}</h2>
                <p>Save client billing details to Supabase for quick reuse.</p>
              </div>
              <button className="modal-close" onClick={() => setClientModal(null)}><Icon name="x" size={16} /></button>
            </div>
            <form onSubmit={handleSaveClient}>
              <div className="modal-section">
                <div className="form-grid">
                  <Field label="Client name" placeholder="e.g. Avery & Co." value={clientModal.name} onChange={(v) => setClientModal((c) => ({ ...c, name: v }))} />
                  <Field label="Email" type="email" placeholder="accounts@client.com" value={clientModal.email} onChange={(v) => setClientModal((c) => ({ ...c, email: v }))} />
                  <Field label="Billing address" placeholder="Street, City, State, PIN" value={clientModal.address} onChange={(v) => setClientModal((c) => ({ ...c, address: v }))} className="span-2" />
                </div>
                {clientError && <p className="login-error" style={{ marginTop: 12 }}>{clientError}</p>}
              </div>
              <div className="modal-footer">
                <span>Saved in Supabase `clients` table.</span>
                <div className="modal-actions">
                  <button type="button" className="modal-cancel" onClick={() => setClientModal(null)}>Cancel</button>
                  <button type="submit" className="modal-done">Save Client</button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}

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
    </div>
  )
}
