import React, { useMemo, useState } from 'react'
import Icon from './Icon'
import Field from './Field'
import { createWorkspaceWithAdmin, listWorkspacesWithMeta, toggleWorkspaceStatus } from '../saasStore'

export default function SuperAdminDashboard({ user, onOpenWorkspace, onLogout }) {
  const [workspaces, setWorkspaces] = useState(() => listWorkspacesWithMeta())
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ workspaceName: '', adminName: '', adminEmail: '', adminPassword: '' })
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return workspaces
    return workspaces.filter(
      (ws) =>
        ws.name.toLowerCase().includes(q) ||
        ws.adminName.toLowerCase().includes(q) ||
        ws.adminEmail.toLowerCase().includes(q)
    )
  }, [workspaces, search])

  const totalInvoices = useMemo(
    () => workspaces.reduce((sum, ws) => sum + (ws.invoiceCount || 0), 0),
    [workspaces]
  )
  const activeCount = useMemo(
    () => workspaces.filter((ws) => ws.status === 'active').length,
    [workspaces]
  )

  const handleCreate = (event) => {
    event.preventDefault()
    if (!form.workspaceName.trim() || !form.adminName.trim() || !form.adminEmail.trim() || !form.adminPassword) {
      setError('All fields are required to provision a new workspace.')
      return
    }
    const result = createWorkspaceWithAdmin(form)
    if (result.error) {
      setError(result.error)
      return
    }
    setWorkspaces(listWorkspacesWithMeta())
    setForm({ workspaceName: '', adminName: '', adminEmail: '', adminPassword: '' })
    setError('')
    setModalOpen(false)
  }

  const handleToggleStatus = (workspaceId) => {
    setWorkspaces(toggleWorkspaceStatus(workspaceId))
  }

  return (
    <div className="min-h-screen bg-[#eef5ec] text-ink">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Icon name="leaf" size={20} />
          </span>
          <span>Invoice Generator</span>
          <span className="role-pill super">Super Admin</span>
        </div>
        <div className="top-actions">
          <span className="user-chip">{user.email}</span>
          <button className="icon-button" aria-label="Sign out" title="Sign out" onClick={onLogout}>
            <Icon name="logOut" size={17} />
          </button>
        </div>
      </header>

      <main className="saas-shell">
        <div className="page-intro">
          <div>
            <p className="eyebrow">PLATFORM CONSOLE</p>
            <h1>User Workspaces</h1>
            <p className="muted">Provision tenant workspaces, manage admin access, and enter any workspace.</p>
          </div>
          <button className="print-button" onClick={() => setModalOpen(true)}>
            <Icon name="plus" size={16} /> New User Workspace
          </button>
        </div>

        <div className="saas-kpis">
          <div className="kpi-card">
            <span className="kpi-icon"><Icon name="building" size={18} /></span>
            <div>
              <small>Total Workspaces</small>
              <strong>{workspaces.length}</strong>
            </div>
          </div>
          <div className="kpi-card">
            <span className="kpi-icon"><Icon name="checkCircle" size={18} /></span>
            <div>
              <small>Active Workspaces</small>
              <strong>{activeCount}</strong>
            </div>
          </div>
          <div className="kpi-card">
            <span className="kpi-icon"><Icon name="document" size={18} /></span>
            <div>
              <small>Total Invoices</small>
              <strong>{totalInvoices}</strong>
            </div>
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
                placeholder="Search by workspace, admin name, or email..."
              />
            </div>
            <span className="saas-count">{filtered.length} workspace{filtered.length === 1 ? '' : 's'}</span>
          </div>

          <div className="saas-table-wrap">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Workspace</th>
                  <th>Admin User</th>
                  <th>Status</th>
                  <th className="num">Invoices</th>
                  <th>Created</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="saas-empty">No matching workspaces found.</td>
                  </tr>
                ) : (
                  filtered.map((ws) => (
                    <tr key={ws.id}>
                      <td>
                        <div className="ws-cell">
                          <strong>{ws.name}</strong>
                          <small>{ws.id}</small>
                        </div>
                      </td>
                      <td>
                        <div className="ws-cell">
                          <strong>{ws.adminName}</strong>
                          <small>{ws.adminEmail}</small>
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${ws.status}`}>
                          {ws.status === 'active' ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="num"><strong>{ws.invoiceCount}</strong></td>
                      <td>{new Date(ws.createdAt).toLocaleDateString()}</td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <button className="action-btn primary" onClick={() => onOpenWorkspace(ws.id)}>
                            <Icon name="externalLink" size={14} /> Access Workspace
                          </button>
                          <button
                            className="action-btn subtle"
                            onClick={() => handleToggleStatus(ws.id)}
                            title={ws.status === 'active' ? 'Suspend workspace' : 'Activate workspace'}
                          >
                            <Icon name={ws.status === 'active' ? 'ban' : 'checkCircle'} size={14} />
                            {ws.status === 'active' ? 'Suspend' : 'Activate'}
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

      {modalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setModalOpen(false)}>
          <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="create-ws-title">
            <div className="modal-header">
              <div>
                <p className="eyebrow">PROVISION TENANT</p>
                <h2 id="create-ws-title">New User Workspace</h2>
                <p>Create a workspace and assign an admin login for invoice generation.</p>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)} aria-label="Close modal">
                <Icon name="x" size={16} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-section">
                <div className="form-grid">
                  <Field
                    label="Workspace / Business name"
                    placeholder="e.g. Horizon Landscapes"
                    value={form.workspaceName}
                    onChange={(v) => setForm((f) => ({ ...f, workspaceName: v }))}
                    className="span-2"
                  />
                  <Field
                    label="Admin full name"
                    placeholder="e.g. Priya Sharma"
                    value={form.adminName}
                    onChange={(v) => setForm((f) => ({ ...f, adminName: v }))}
                  />
                  <Field
                    label="Admin email"
                    type="email"
                    placeholder="priya@horizon.com"
                    value={form.adminEmail}
                    onChange={(v) => setForm((f) => ({ ...f, adminEmail: v }))}
                  />
                  <Field
                    label="Initial password"
                    type="password"
                    placeholder="Set login password"
                    value={form.adminPassword}
                    onChange={(v) => setForm((f) => ({ ...f, adminPassword: v }))}
                    className="span-2"
                  />
                </div>
                {error && <p className="login-error" style={{ marginTop: 14 }}>{error}</p>}
              </div>
              <div className="modal-footer">
                <span>Admin can sign in immediately after creation.</span>
                <div className="modal-actions">
                  <button type="button" className="modal-cancel" onClick={() => setModalOpen(false)}>Cancel</button>
                  <button type="submit" className="modal-done">Create Workspace</button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
