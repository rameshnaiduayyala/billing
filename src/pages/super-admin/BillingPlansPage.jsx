import React, { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Icon from '../../components/Icon'
import PlanFormModal from './PlanFormModal'
import { deleteBillingPlan } from '../../saasStore'

export default function BillingPlansPage() {
  const { plans, setPlans, loading, createTrigger } = useOutletContext()
  const [modalTarget, setModalTarget] = useState(undefined) // undefined = closed, null = new, obj = edit

  useEffect(() => {
    if (createTrigger > 0) setModalTarget(null)
  }, [createTrigger])

  const handleDelete = async (plan) => {
    if (!window.confirm(`Delete billing plan "${plan.name}"?`)) return
    const res = await deleteBillingPlan(plan.id)
    if (res.error) {
      window.alert(res.error)
      return
    }
    setPlans(res.plans)
  }

  return (
    <>
      <section className="editor-card saas-table-card">
        <div className="saas-toolbar">
          <span className="saas-count">Supabase `billing_plans` ({plans.length})</span>
          <button className="action-btn primary" onClick={() => setModalTarget(null)}>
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
                        <button className="action-btn subtle" onClick={() => setModalTarget(p)}>Edit</button>
                        <button className="action-btn danger icon-only" onClick={() => handleDelete(p)} title={`Delete ${p.name}`}>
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

      {modalTarget !== undefined && (
        <PlanFormModal
          initialPlan={modalTarget}
          defaultSortOrder={plans.length}
          onClose={() => setModalTarget(undefined)}
          onSaved={(nextPlans) => {
            setPlans(nextPlans)
            setModalTarget(undefined)
          }}
        />
      )}
    </>
  )
}
