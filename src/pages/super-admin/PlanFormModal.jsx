import React, { useState } from 'react'
import ModalDialog from '../../components/ui/ModalDialog'
import Field, { SelectField } from '../../components/Field'
import { saveBillingPlan } from '../../saasStore'

export default function PlanFormModal({ initialPlan, defaultSortOrder = 0, onSaved, onClose }) {
  const [form, setForm] = useState(() =>
    initialPlan
      ? {
          id: initialPlan.id,
          name: initialPlan.name || '',
          description: initialPlan.description || '',
          price_inr: initialPlan.price_inr ?? 0,
          billing_interval: initialPlan.billing_interval || 'month',
          invoice_limit: initialPlan.invoice_limit === null || initialPlan.invoice_limit === undefined ? '' : String(initialPlan.invoice_limit),
          featuresText: Array.isArray(initialPlan.features) ? initialPlan.features.join('\n') : '',
          is_active: initialPlan.is_active !== false,
          sort_order: initialPlan.sort_order ?? 0,
        }
      : {
          id: null,
          name: '',
          description: '',
          price_inr: 0,
          billing_interval: 'month',
          invoice_limit: '',
          featuresText: '',
          is_active: true,
          sort_order: defaultSortOrder,
        }
  )
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('Plan name is required.')
      return
    }
    const features = form.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const res = await saveBillingPlan({ ...form, features })
    if (res.error) {
      setError(res.error)
      return
    }
    onSaved(res.plans)
  }

  return (
    <ModalDialog
      eyebrow="SUBSCRIPTION CATALOG"
      title={form.id ? 'Edit Billing Plan' : 'New Billing Plan'}
      subtitle="Configure plan pricing, invoice quota, and features in Supabase."
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <span>Saved to Supabase `billing_plans`.</span>
          <div className="modal-actions">
            <button type="button" className="modal-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="modal-done">{form.id ? 'Save Plan' : 'Create Plan'}</button>
          </div>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Plan name" placeholder="e.g. Starter" value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} />
        <Field label="Price (INR)" type="number" placeholder="e.g. 299" value={form.price_inr} onChange={(v) => setForm((f) => ({ ...f, price_inr: v }))} />
        <SelectField label="Billing interval" value={form.billing_interval} onChange={(v) => setForm((f) => ({ ...f, billing_interval: v }))}>
          <option value="month">Monthly</option>
          <option value="year">Yearly</option>
          <option value="one_time">One-time</option>
        </SelectField>
        <Field label="Invoice limit (blank = unlimited)" type="number" placeholder="Unlimited" value={form.invoice_limit} onChange={(v) => setForm((f) => ({ ...f, invoice_limit: v }))} />
        <Field label="Description" placeholder="Short summary for pricing card" value={form.description} onChange={(v) => setForm((f) => ({ ...f, description: v }))} />
        <Field label="Sort order" type="number" value={form.sort_order} onChange={(v) => setForm((f) => ({ ...f, sort_order: v }))} />
      </div>
      <label className="notes-editor" style={{ marginTop: 14 }}>
        <span>Features (one per line)</span>
        <textarea
          rows="4"
          placeholder={'Unlimited invoices\nCustom rubber stamp\nPublic shareable links'}
          value={form.featuresText}
          onChange={(e) => setForm((f) => ({ ...f, featuresText: e.target.value }))}
        />
      </label>
      <label className="tax-toggle" style={{ margin: '14px 0 0' }}>
        <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
        <span>
          <strong>Active plan</strong>
          <small>Visible to workspaces when active</small>
        </span>
      </label>
      {error && <p className="login-error" style={{ marginTop: 14 }}>{error}</p>}
    </ModalDialog>
  )
}
