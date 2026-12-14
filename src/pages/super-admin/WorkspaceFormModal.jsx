import React, { useEffect, useState } from 'react'
import ModalDialog from '../../components/ui/ModalDialog'
import Field, { SelectField } from '../../components/Field'
import Icon from '../../components/Icon'
import { PLAN_LIMITS, createWorkspaceAsSuperAdmin, getWorkspace, updateWorkspacePlan, updateWorkspaceProfile } from '../../saasStore'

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

export default function WorkspaceFormModal({ editingWorkspace, plans = [], onSaved, onClose }) {
  const editingId = editingWorkspace?.id || null
  const [form, setForm] = useState(emptyForm)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!editingWorkspace) {
      setForm(emptyForm)
      return
    }
    getWorkspace(editingWorkspace.id).then((full) => {
      setForm({
        workspaceName: full?.business?.name || editingWorkspace.name || '',
        adminName: full?.business?.contact || '',
        adminEmail: full?.business?.email || '',
        password: '',
        phone: full?.business?.phone || '',
        address: full?.business?.address || '',
        taxRate: full?.business?.tax || '18%',
        planId: full?.plan || editingWorkspace.plan || 'free',
        logo: full?.logo || null,
      })
    })
  }, [editingWorkspace])

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setForm((f) => ({ ...f, logo: dataUrl }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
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
      onSaved('')
    } else {
      const result = await createWorkspaceAsSuperAdmin(form)
      if (result.error) {
        setError(result.error)
        return
      }
      onSaved(
        result.confirmationNotice ||
          (form.password
            ? `Workspace "${form.workspaceName.trim()}" created with admin user ${form.adminEmail.trim().toLowerCase()}.`
            : `Workspace "${form.workspaceName.trim()}" created.`)
      )
    }
  }

  const planOptions =
    plans.length > 0
      ? plans.map((p) => ({
          id: p.name.toLowerCase(),
          name: p.name,
          price: `₹${Number(p.price_inr || 0)}/${p.billing_interval || 'month'}`,
        }))
      : Object.values(PLAN_LIMITS)

  return (
    <ModalDialog
      eyebrow={editingId ? 'UPDATE WORKSPACE' : 'PROVISION WORKSPACE'}
      title={editingId ? 'Edit Workspace' : 'New Workspace'}
      subtitle={editingId ? 'Update business details, logo, tax rate, and subscription plan.' : 'Create a new Supabase-backed business workspace.'}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <span>Saved directly to Supabase.</span>
          <div className="modal-actions">
            <button type="button" className="modal-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="modal-done">{editingId ? 'Save Changes' : 'Create Workspace'}</button>
          </div>
        </>
      }
    >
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
        <Field label="Workspace / Business name" placeholder="e.g. Horizon Landscapes" value={form.workspaceName} onChange={(v) => setForm((f) => ({ ...f, workspaceName: v }))} />
        <Field label="Admin full name" placeholder="e.g. Priya Sharma" value={form.adminName} onChange={(v) => setForm((f) => ({ ...f, adminName: v }))} />
        <Field label="Admin email" type="email" placeholder="priya@horizon.com" value={form.adminEmail} onChange={(v) => setForm((f) => ({ ...f, adminEmail: v }))} />
        <label className="field">
          <span>{editingId ? 'New password (optional)' : 'Login password'}</span>
          <div className="modal-password-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder={editingId ? 'Leave blank to keep current' : 'Min 6 characters'}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
            <button type="button" className="password-toggle" onClick={() => setShowPassword((p) => !p)} aria-label="Toggle password">
              <Icon name={showPassword ? 'eyeOff' : 'eye'} size={15} />
            </button>
          </div>
        </label>
        <Field label="Phone number" placeholder="+91 98765 43210" value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
        <SelectField label="Subscription plan" value={form.planId} onChange={(v) => setForm((f) => ({ ...f, planId: v }))}>
          {planOptions.map((p) => (
            <option key={p.id} value={p.id}>{p.name} ({p.price})</option>
          ))}
        </SelectField>
        <div className="address-tax-row">
          <Field label="Registered address" multiline rows={3} placeholder={'Street address\nCity, State, PIN'} value={form.address} onChange={(v) => setForm((f) => ({ ...f, address: v }))} />
          <Field label="Default tax rate" placeholder="e.g. 18%" value={form.taxRate} onChange={(v) => setForm((f) => ({ ...f, taxRate: v }))} />
        </div>
      </div>
      {error && <p className="login-error" style={{ marginTop: 14 }}>{error}</p>}
    </ModalDialog>
  )
}
