import React from 'react'
import { useOutletContext } from 'react-router-dom'
import Icon from '../../components/Icon'
import { updateWorkspacePlan } from '../../saasStore'

export default function PlanUsagePage() {
  const { workspace, plans, usage, refreshAll, setLimitError } = useOutletContext()

  const handleSwitchPlan = async (planId) => {
    await updateWorkspacePlan(workspace.id, planId)
    setLimitError('')
    await refreshAll()
  }

  return (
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
              {(p.features || []).map((f) => (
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
  )
}
