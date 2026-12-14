import React from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'

export default function AppShellLayout({
  user,
  workspaceName,
  roleLabel,
  isSuperAdminBadge = false,
  leftSlot,
  actionsSlot,
  children,
  shellClass = 'min-h-screen bg-[#eef5ec] text-ink',
}) {
  const navigate = useNavigate()

  return (
    <div className={shellClass}>
      {user?.role === 'super_admin' && workspaceName && (
        <div className="impersonation-bar">
          <span>
            <Icon name="shield" size={14} /> Viewing <strong>{workspaceName}</strong> as Super Admin
          </span>
          <button onClick={() => navigate('/super-admin/workspaces')}>
            <Icon name="arrowLeft" size={14} /> Back to Super Admin
          </button>
        </div>
      )}

      <header className="topbar">
        <div className="brand">
          {leftSlot}
          <span className="brand-mark">
            <Icon name="leaf" size={20} />
          </span>
          <span>Invoice Generator</span>
          {roleLabel && (
            <span className={`role-pill ${isSuperAdminBadge ? 'super' : ''}`}>{roleLabel}</span>
          )}
        </div>
        <div className="top-actions">{actionsSlot}</div>
      </header>

      {children}
    </div>
  )
}
