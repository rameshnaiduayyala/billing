import React, { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import AppShellLayout from '../../layouts/AppShellLayout'
import KpiGrid from '../../components/ui/KpiGrid'
import Icon from '../../components/Icon'
import { listAllBillingPlans, listWorkspacesWithMeta } from '../../saasStore'

export default function SuperAdminLayout({ user, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [workspaces, setWorkspaces] = useState([])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [createTrigger, setCreateTrigger] = useState(0)

  const isPlansRoute = location.pathname.includes('/super-admin/plans')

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

  const totalInvoices = useMemo(
    () => workspaces.reduce((sum, ws) => sum + (ws.invoiceCount || 0), 0),
    [workspaces]
  )
  const activeCount = useMemo(
    () => workspaces.filter((ws) => ws.status === 'active').length,
    [workspaces]
  )

  const kpis = [
    { icon: 'building', label: 'Total Workspaces', value: workspaces.length },
    { icon: 'checkCircle', label: 'Active Workspaces', value: activeCount },
    { icon: 'document', label: 'Total Invoices', value: totalInvoices },
    { icon: 'creditCard', label: 'Billing Plans', value: plans.length },
  ]

  return (
    <AppShellLayout
      user={user}
      roleLabel="Super Admin"
      isSuperAdminBadge
      actionsSlot={
        <>
          <span className="user-chip">{user.email}</span>
          <button className="icon-button" aria-label="Sign out" title="Sign out" onClick={onLogout}>
            <Icon name="logOut" size={17} />
          </button>
        </>
      }
    >
      <main className="saas-shell">
        <div className="page-intro">
          <div>
            <p className="eyebrow">PLATFORM CONSOLE</p>
            <h1>{isPlansRoute ? 'Billing Plans' : 'User Workspaces'}</h1>
            <p className="muted">
              {isPlansRoute
                ? 'Manage subscription tiers, invoice quotas, and pricing in Supabase.'
                : 'Live Supabase workspaces across the platform. Enter any workspace to manage invoices.'}
            </p>
          </div>
          <button className="print-button" onClick={() => setCreateTrigger((c) => c + 1)}>
            <Icon name="plus" size={16} /> {isPlansRoute ? 'New Plan' : 'New Workspace'}
          </button>
        </div>

        {notice && (
          <div className="limit-banner" style={{ marginBottom: 18 }}>
            <span><Icon name="alertCircle" size={15} /> {notice}</span>
            <button onClick={() => setNotice('')}>Dismiss</button>
          </div>
        )}

        <KpiGrid items={kpis} columns={4} />

        <div className="saas-subnav">
          <NavLink to="/super-admin/workspaces" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="building" size={15} /> Workspaces ({workspaces.length})
          </NavLink>
          <NavLink to="/super-admin/plans" className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="creditCard" size={15} /> Billing Plans ({plans.length})
          </NavLink>
        </div>

        <Outlet
          context={{
            workspaces,
            setWorkspaces,
            plans,
            setPlans,
            loading,
            refresh,
            setNotice,
            createTrigger,
            onOpenWorkspace: (wsId) => navigate(`/w/${wsId}/invoices`),
          }}
        />
      </main>
    </AppShellLayout>
  )
}
