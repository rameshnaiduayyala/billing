import React, { useEffect, useMemo, useState } from 'react'
import Icon from './Icon'
import Field, { SelectField } from './Field'
import {
  PLAN_LIMITS,
  createWorkspaceAsSuperAdmin,
  deleteBillingPlan,
  deleteWorkspaceAsSuperAdmin,
  getWorkspace,
  listAllBillingPlans,
  listWorkspacesWithMeta,
  saveBillingPlan,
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

const emptyPlanForm = {
  id: null,
  name: '',
  description: '',
  price_inr: 0,
  billing_interval: 'month',
  invoice_limit: '',
  featuresText: '',
  is_active: true,
  sort_order: 0,
}

export default function SuperAdminDashboard({ user, onOpenWorkspace, onLogout }) {
  const [section, setSection] = useState('workspaces') // workspaces | plans
  const [workspaces, setWorkspaces] = useState([])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [planModalOpen, setPlanModalOpen] = useState(false)
  const [planForm, setPlanForm] = useState(emptyPlanForm)
  const [planError, setPlanError] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const refresh = async () => {
    setLoading(true)
    const [wsList, planList] = await Promise.all([listWorkspacesWithMeta(), listAllBillingPlans()])
    setWorkspaces(wsList)
    setPlans(planList)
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
          (form.password
            ? `Workspace "${form.workspaceName.trim()}" created with admin user ${form.adminEmail.trim().toLowerCase()}.`
            : `Workspace "${form.workspaceName.trim()}" created.`)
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

  const openNewPlanModal = () => {
    setPlanForm({ ...emptyPlanForm, sort_order: plans.length })
    setPlanError('')
    setPlanModalOpen(true)
  }

  const openEditPlanModal = (plan) => {
    setPlanForm({
      id: plan.id,
      name: plan.name || '',
      description: plan.description || '',
      price_inr: plan.price_inr ?? 0,
      billing_interval: plan.billing_interval || 'month',
      invoice_limit: plan.invoice_limit === null || plan.invoice_limit === undefined ? '' : String(plan.invoice_limit),
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
      is_active: plan.is_active !== false,
      sort_order: plan.sort_order ?? 0,
    })
    setPlanError('')
    setPlanModalOpen(true)
  }

  const handleSavePlan = async (event) => {
    event.preventDefault()
    if (!planForm.name.trim()) {
      setPlanError('Plan name is required.')
      return
    }
    const features = planForm.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const res = await saveBillingPlan({ ...planForm, features })
    if (res.error) {
      setPlanError(res.error)
      return
    }
    setPlans(res.plans)
    setPlanError('')
    setPlanModalOpen(false)
  }

  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`Delete billing plan "${plan.name}"?`)) return
    const res = await deleteBillingPlan(plan.id)
    if (res.error) {
      window.alert(res.error)
      return
    }
    setPlans(res.plans)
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
          <button className="print-button" onClick={section === 'plans' ? openNewPlanModal : openNewModal}>
            <Icon name="plus" size={16} /> {section === 'plans' ? 'New Plan' : 'New Workspace'}
          </button>
        </div>

        {notice && (
          <div className="limit-banner" style={{ marginBottom: 18 }}>
            <span><Icon name="alertCircle" size={15} /> {notice}</span>
            <button onClick={() => setNotice('')}>Dismiss</button>
          </div>
        )}

        <div className="saas-kpis four-col">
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
          <div className="kpi-card">
            <span className="kpi-icon"><Icon name="creditCard" size={18} /></span>
            <div>
              <small>Billing Plans</small>
              <strong>{plans.length}</strong>
            </div>
          </div>
        </div>

        <div className="saas-subnav">
          <button className={section === 'workspaces' ? 'active' : ''} onClick={() => setSection('workspaces')}>
            <Icon name="building" size={15} /> Workspaces ({workspaces.length})
          </button>
          <button className={section === 'plans' ? 'active' : ''} onClick={() => setSection('plans')}>
            <Icon name="creditCard" size={15} /> Billing Plans ({plans.length})
          </button>
        </div>

        {section === 'workspaces' && (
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
                  <th className="num">Invoice Quota</th>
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
                      <td className="num">
                        <div className="quota-cell">
                          <strong>
                            {ws.invoiceCount} / {ws.invoiceLimit === null || ws.invoiceLimit === undefined ? '∞' : ws.invoiceLimit}
                          </strong>
                          {ws.invoiceLimit > 0 && (
                            <div className="quota-bar">
                              <i
                                style={{
                                  width: `${Math.min(100, Math.round((ws.invoiceCount / ws.invoiceLimit) * 100))}%`,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </td>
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
        )}

        {section === 'plans' && (
          <section className="editor-card saas-table-card">
            <div className="saas-toolbar">
              <span className="saas-count">Supabase `billing_plans` ({plans.length})</span>
              <button className="action-btn primary" onClick={openNewPlanModal}>
                <Icon name="plus" size={14} /> Add Plan
              </button>
            </div>
            <div className="saas-table-wrap">
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Price</th>
                    <th>Interval</th>
                    <th className="num">Invoice Limit</th>
                    <th>Status</th>
                    <th className="actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="6" className="saas-empty">Loading billing plans from Supabase…</td></tr>
                  ) : plans.length === 0 ? (
                    <tr><td colSpan="6" className="saas-empty">No billing plans yet. Click <strong>Add Plan</strong> to create one.</td></tr>
                  ) : (
                    plans.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div className="ws-cell">
                            <strong>{p.name}</strong>
                            <small>{p.description || '—'}</small>
                          </div>
                        </td>
                        <td><strong>₹{Number(p.price_inr || 0).toLocaleString('en-IN')}</strong></td>
                        <td>{p.billing_interval}</td>
                        <td className="num">{p.invoice_limit === null || p.invoice_limit === undefined ? 'Unlimited' : p.invoice_limit}</td>
                        <td>
                          <span className={`status-pill ${p.is_active ? 'active' : 'suspended'}`}>
                            {p.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="actions-col">
                          <div className="row-actions">
                            <button className="action-btn subtle" onClick={() => openEditPlanModal(p)}>Edit</button>
                            <button className="action-btn danger icon-only" onClick={() => handleDeletePlan(p)} title={`Delete ${p.name}`}>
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
                      {(plans.length > 0
                        ? plans.map((p) => ({
                            id: p.name.toLowerCase(),
                            name: p.name,
                            price: `₹${Number(p.price_inr || 0)}/${p.billing_interval || 'month'}`,
                          }))
                        : Object.values(PLAN_LIMITS)
                      ).map((p) => (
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

      {planModalOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setPlanModalOpen(false)}>
          <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="plan-modal-title">
            <div className="modal-header">
              <div>
                <p className="eyebrow">SUBSCRIPTION CATALOG</p>
                <h2 id="plan-modal-title">{planForm.id ? 'Edit Billing Plan' : 'New Billing Plan'}</h2>
                <p>Configure plan pricing, invoice quota, and features in Supabase.</p>
              </div>
              <button className="modal-close" onClick={() => setPlanModalOpen(false)} aria-label="Close modal">
                <Icon name="x" size={16} />
              </button>
            </div>
            <form onSubmit={handleSavePlan}>
              <div className="settings-modal-body">
                <div className="modal-section">
                  <div className="form-grid">
                    <Field
                      label="Plan name"
                      placeholder="e.g. Starter"
                      value={planForm.name}
                      onChange={(v) => setPlanForm((f) => ({ ...f, name: v }))}
                    />
                    <Field
                      label="Price (INR)"
                      type="number"
                      placeholder="e.g. 299"
                      value={planForm.price_inr}
                      onChange={(v) => setPlanForm((f) => ({ ...f, price_inr: v }))}
                    />
                    <SelectField
                      label="Billing interval"
                      value={planForm.billing_interval}
                      onChange={(v) => setPlanForm((f) => ({ ...f, billing_interval: v }))}
                    >
                      <option value="month">Monthly</option>
                      <option value="year">Yearly</option>
                      <option value="one_time">One-time</option>
                    </SelectField>
                    <Field
                      label="Invoice limit (blank = unlimited)"
                      type="number"
                      placeholder="Unlimited"
                      value={planForm.invoice_limit}
                      onChange={(v) => setPlanForm((f) => ({ ...f, invoice_limit: v }))}
                    />
                    <Field
                      label="Description"
                      placeholder="Short summary for pricing card"
                      value={planForm.description}
                      onChange={(v) => setPlanForm((f) => ({ ...f, description: v }))}
                    />
                    <Field
                      label="Sort order"
                      type="number"
                      value={planForm.sort_order}
                      onChange={(v) => setPlanForm((f) => ({ ...f, sort_order: v }))}
                    />
                  </div>
                  <label className="notes-editor" style={{ marginTop: 14 }}>
                    <span>Features (one per line)</span>
                    <textarea
                      rows="4"
                      placeholder={'Unlimited invoices\nCustom rubber stamp\nPublic shareable links'}
                      value={planForm.featuresText}
                      onChange={(e) => setPlanForm((f) => ({ ...f, featuresText: e.target.value }))}
                    />
                  </label>
                  <label className="tax-toggle" style={{ margin: '14px 0 0' }}>
                    <input
                      type="checkbox"
                      checked={planForm.is_active}
                      onChange={(e) => setPlanForm((f) => ({ ...f, is_active: e.target.checked }))}
                    />
                    <span>
                      <strong>Active plan</strong>
                      <small>Visible to workspaces when active</small>
                    </span>
                  </label>
                  {planError && <p className="login-error" style={{ marginTop: 14 }}>{planError}</p>}
                </div>
              </div>
              <div className="modal-footer">
                <span>Saved to Supabase `billing_plans`.</span>
                <div className="modal-actions">
                  <button type="button" className="modal-cancel" onClick={() => setPlanModalOpen(false)}>Cancel</button>
                  <button type="submit" className="modal-done">{planForm.id ? 'Save Plan' : 'Create Plan'}</button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
