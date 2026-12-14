import React, { useEffect, useMemo, useState } from 'react'
import Icon from './Icon'
import Field, { SelectField } from './Field'
import {
  PLAN_LIMITS,
  createWorkspaceAsSuperAdmin,
  deleteWorkspaceAsSuperAdmin,
  getWorkspace,
  listWorkspacesWithMeta,
  updateWorkspacePlan,
  updateWorkspaceProfile,
} from '../saasStore'

const emptyForm = {
  workspaceName: '',
  adminName: '',
  adminEmail: '',
  password: '',
  phone: '',
  address: '',
  taxRate: '18%',
  planId: 'free',
  logo: null,
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

export default function SuperAdminDashboard({ user, onOpenWorkspace, onLogout }) {
  const [workspaces, setWorkspaces] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const refresh = async () => {
    setLoading(true)
    const list = await listWorkspacesWithMeta()
    setWorkspaces(list)
    setLoading(false)
  }

  useEffect(() => {
    refresh()
  }, [])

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

  const openNewModal = () => {
    setEditingId(null)
    setShowPassword(false)
    setForm(emptyForm)
    setError('')
    setModalOpen(true)
  }

  const openEditModal = async (ws) => {
    setError('')
    setShowPassword(false)
    const full = await getWorkspace(ws.id)
    setEditingId(ws.id)
    setForm({
      workspaceName: full?.business?.name || ws.name || '',
      adminName: full?.business?.contact || '',
      adminEmail: full?.business?.email || '',
      password: '',
      phone: full?.business?.phone || '',
      address: full?.business?.address || '',
      taxRate: full?.business?.tax || '18%',
      planId: full?.plan || ws.plan || 'free',
      logo: full?.logo || null,
    })
    setModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!form.workspaceName.trim()) {
      setError('Workspace name is required.')
      return
    }
    if (!editingId && (!form.adminEmail.trim() || !form.password)) {
      setError('Admin email and login password are required to create a workspace admin user.')
      return
    }
    if (editingId) {
      await updateWorkspaceProfile(editingId, {
        business: {
          name: form.workspaceName.trim(),
          contact: form.adminName.trim(),
          email: form.adminEmail.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          tax: form.taxRate.trim(),
        },
        logo: form.logo,
      })
      await updateWorkspacePlan(editingId, form.planId)
    } else {
      const result = await createWorkspaceAsSuperAdmin(form)
      if (result.error) {
        setError(result.error)
        return
      }
      setNotice(
        result.confirmationNotice ||
          `Workspace "${form.workspaceName.trim()}" created with admin user ${form.adminEmail.trim().toLowerCase()}.`
      )
    }
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setModalOpen(false)
    await refresh()
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setForm((f) => ({ ...f, logo: dataUrl }))
  }

  const handleDeleteWorkspace = async (ws) => {
    if (!window.confirm(`Delete workspace "${ws.name}" and all its invoices? This cannot be undone.`)) {
      return
    }
    const res = await deleteWorkspaceAsSuperAdmin(ws.id)
    if (res.error) {
      window.alert(res.error)
      return
    }
    setWorkspaces(res.workspaces)
  }

  return (
    <div className="min-h-screen bg-[#eef5ec] text-ink">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Icon name="leaf" size={20} /></span>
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
            <p className="muted">Live Supabase workspaces across the platform. Enter any workspace to manage invoices.</p>
          </div>
          <button className="print-button" onClick={openNewModal}>
            <Icon name="plus" size={16} /> New Workspace
          </button>
        </div>

        {notice && (
          <div className="limit-banner" style={{ marginBottom: 18 }}>
            <span><Icon name="alertCircle" size={15} /> {notice}</span>
            <button onClick={() => setNotice('')}>Dismiss</button>
          </div>
        )}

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
                placeholder="Search by workspace, contact name, or email..."
              />
            </div>
            <span className="saas-count">{filtered.length} workspace{filtered.length === 1 ? '' : 's'}</span>
          </div>

          <div className="saas-table-wrap">
            <table className="saas-table">
              <thead>
                <tr>
                  <th>Workspace</th>
                  <th>Contact</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th className="num">Invoices</th>
                  <th>Created</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="saas-empty">Loading workspaces from Supabase…</td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="saas-empty">No workspaces found.</td>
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
                        <span className="role-pill">{(ws.plan || 'free').toUpperCase()}</span>
                      </td>
                      <td>
                        <span className={`status-pill ${ws.status === 'active' ? 'active' : 'suspended'}`}>
                          {ws.status}
                        </span>
                      </td>
                      <td className="num"><strong>{ws.invoiceCount}</strong></td>
                      <td>{new Date(ws.createdAt).toLocaleDateString()}</td>
                      <td className="actions-col">
                        <div className="row-actions">
                          <button className="action-btn primary" onClick={() => onOpenWorkspace(ws.id)}>
                            <Icon name="externalLink" size={14} /> Access
                          </button>
                          <button className="action-btn subtle" onClick={() => openEditModal(ws)}>
                            Edit
                          </button>
                          <button
                            className="action-btn danger icon-only"
                            onClick={() => handleDeleteWorkspace(ws)}
                            title={`Delete ${ws.name}`}
                            aria-label={`Delete ${ws.name}`}
                          >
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

      {modalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setModalOpen(false)}>
          <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="create-ws-title">
            <div className="modal-header">
              <div>
                <p className="eyebrow">{editingId ? 'UPDATE WORKSPACE' : 'PROVISION WORKSPACE'}</p>
                <h2 id="create-ws-title">{editingId ? 'Edit Workspace' : 'New Workspace'}</h2>
                <p>{editingId ? 'Update business details, logo, tax rate, and subscription plan.' : 'Create a new Supabase-backed business workspace.'}</p>
              </div>
              <button className="modal-close" onClick={() => setModalOpen(false)} aria-label="Close modal">
                <Icon name="x" size={16} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="settings-modal-body">
                <div className="modal-section">
                  <div className="modal-logo-row">
                    <div className="modal-logo-preview">
                      {form.logo ? <img src={form.logo} alt="Workspace logo" /> : <Icon name="leaf" size={20} />}
                    </div>
                    <div>
                      <strong>Business logo</strong>
                      <small>Optional · PNG, JPG, or WebP</small>
                    </div>
                    <label className="modal-upload">
                      <Icon name="upload" size={14} />
                      {form.logo ? 'Change logo' : 'Upload logo'}
                      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} />
                    </label>
                  </div>
                  <div className="form-grid">
                    <Field
                      label="Workspace / Business name"
                      placeholder="e.g. Horizon Landscapes"
                      value={form.workspaceName}
                      onChange={(v) => setForm((f) => ({ ...f, workspaceName: v }))}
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
                    <label className="field">
                      <span>{editingId ? 'New password (optional)' : 'Login password'}</span>
                      <div className="modal-password-wrap">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder={editingId ? 'Leave blank to keep current' : 'Min 6 characters'}
                          value={form.password}
                          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          <Icon name={showPassword ? 'eyeOff' : 'eye'} size={15} />
                        </button>
                      </div>
                    </label>
                    <Field
                      label="Phone number"
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
                    />
                    <div className="address-tax-row">
                      <Field
                        label="Registered address"
                        placeholder="Street address, City, State, PIN"
                        value={form.address}
                        onChange={(v) => setForm((f) => ({ ...f, address: v }))}
                      />
                      <Field
                        label="Default tax rate"
                        placeholder="e.g. 18%"
                        value={form.taxRate}
                        onChange={(v) => setForm((f) => ({ ...f, taxRate: v }))}
                      />
                    </div>
                    <SelectField
                      label="Subscription plan"
                      value={form.planId}
                      onChange={(v) => setForm((f) => ({ ...f, planId: v }))}
                    >
                      {Object.values(PLAN_LIMITS).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.price})
                        </option>
                      ))}
                    </SelectField>
                  </div>
                  {error && <p className="login-error" style={{ marginTop: 14 }}>{error}</p>}
                </div>
              </div>
              <div className="modal-footer">
                <span>Saved directly to Supabase.</span>
                <div className="modal-actions">
                  <button type="button" className="modal-cancel" onClick={() => setModalOpen(false)}>Cancel</button>
                  <button type="submit" className="modal-done">{editingId ? 'Save Changes' : 'Create Workspace'}</button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
