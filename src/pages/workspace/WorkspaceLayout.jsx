import React, { useEffect, useMemo, useState } from 'react'
import { NavLink, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom'
import AppShellLayout from '../../layouts/AppShellLayout'
import KpiGrid from '../../components/ui/KpiGrid'
import Icon from '../../components/Icon'
import SettingsModal from '../../components/SettingsModal'
import { lineAmount } from '../../calculations'
import {
  PLAN_LIMITS,
  getBillingPlans,
  getWorkspace,
  getWorkspaceUsage,
  listClients,
  listInvoices,
  listMembers,
  updateWorkspaceProfile,
} from '../../saasStore'

const moneyFmt = (n) => `₹${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function invoiceTotal(inv, taxRate) {
  const sections = Array.isArray(inv.sections) && inv.sections.length
    ? inv.sections
    : [{ columns: inv.columns || [], items: inv.items || [] }]
  const subtotal = sections.reduce(
    (acc, sec) => acc + (sec.items || []).reduce((sum, row) => sum + lineAmount(row, sec.columns || [], inv.calculationMode), 0),
    0
  )
  const charges = (inv.charges || []).reduce((sum, c) => sum + Number(c.amount || 0), 0)
  const advances = (inv.advances || []).reduce((sum, a) => sum + Number(a.amount || 0), 0)
  const taxable = subtotal + charges
  const tax = inv.taxEnabled ? taxable * (Number.parseFloat(taxRate || 0) / 100) : 0
  return Math.max(0, taxable + tax - Number(inv.discount || 0) - advances)
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

export default function WorkspaceLayout({ user, onLogout }) {
  const { workspaceId } = useParams()
  const navigate = useNavigate()
  const [workspace, setWorkspace] = useState(null)
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [members, setMembers] = useState([])
  const [plans, setPlans] = useState(Object.values(PLAN_LIMITS))
  const [usage, setUsage] = useState({
    plan: PLAN_LIMITS.free,
    invoicesCount: 0,
    clientsCount: 0,
    membersCount: 0,
    canCreateInvoice: true,
    canAddClient: true,
    canAddMember: true,
  })
  const [loading, setLoading] = useState(true)
  const [limitError, setLimitError] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)

  const refreshAll = async () => {
    setLoading(true)
    const [ws, invList, cliList, memList, usg, planList] = await Promise.all([
      getWorkspace(workspaceId),
      listInvoices(workspaceId),
      listClients(workspaceId),
      listMembers(workspaceId),
      getWorkspaceUsage(workspaceId),
      getBillingPlans(),
    ])
    setWorkspace(ws)
    setInvoices(invList)
    setClients(cliList)
    setMembers(memList)
    setUsage(usg)
    if (planList?.length) setPlans(planList)
    setLoading(false)
  }

  useEffect(() => {
    refreshAll()
  }, [workspaceId])

  const totals = useMemo(() => {
    let billed = 0
    let paid = 0
    let outstanding = 0
    for (const inv of invoices) {
      if (inv.status === 'cancelled') continue
      const amt = invoiceTotal(inv, workspace?.business?.tax)
      billed += amt
      if (inv.status === 'paid') paid += amt
      else outstanding += amt
    }
    return { billed, paid, outstanding }
  }, [invoices, workspace?.business?.tax])

  if (loading && !workspace) {
    return (
      <div className="login-page">
        <div className="login-card" style={{ textAlign: 'center' }}>
          <p className="muted">Loading workspace from Supabase…</p>
        </div>
      </div>
    )
  }

  if (!workspace) {
    return <Navigate to={user.role === 'super_admin' ? '/super-admin/workspaces' : '/login'} replace />
  }
  if (user.role !== 'super_admin' && user.workspaceId !== workspaceId) {
    return <Navigate to={`/w/${user.workspaceId}/invoices`} replace />
  }

  const handleNewInvoice = () => {
    if (!usage.canCreateInvoice) {
      setLimitError(`Invoice limit reached (${usage.plan.maxInvoices}) on ${usage.plan.name}. Upgrade your plan to create more.`)
      return
    }
    setLimitError('')
    navigate(`/w/${workspaceId}/invoices/new`)
  }

  const updateBusiness = (key) => async (value) => {
    const nextBusiness = { ...(workspace.business || {}), [key]: value }
    setWorkspace((old) => ({ ...old, business: nextBusiness, name: nextBusiness.name || old.name }))
    await updateWorkspaceProfile(workspaceId, { business: nextBusiness })
  }

  const onLogo = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setWorkspace((old) => ({ ...old, logo: dataUrl }))
    await updateWorkspaceProfile(workspaceId, { business: workspace.business, logo: dataUrl })
  }

  const kpis = [
    { icon: 'document', label: 'Total Billed', value: moneyFmt(totals.billed) },
    { icon: 'checkCircle', label: 'Collected (Paid)', value: moneyFmt(totals.paid) },
    { icon: 'clock', label: 'Outstanding Balance', value: moneyFmt(totals.outstanding), warn: true },
    {
      icon: 'sparkles',
      label: 'Invoice Quota',
      value: `${usage.invoicesCount} / ${usage.plan.maxInvoices === Infinity ? '∞' : usage.plan.maxInvoices}`,
    },
  ]

  return (
    <AppShellLayout
      user={user}
      workspaceName={workspace.name}
      roleLabel={workspace.name}
      actionsSlot={
        <>
          <button className="icon-button" aria-label="Business settings" title="Business settings" onClick={() => setSettingsOpen(true)}>
            <Icon name="settings" size={18} />
          </button>
          <button className="icon-button" aria-label="Sign out" title={`Sign out (${user.email})`} onClick={onLogout}>
            <Icon name="logOut" size={17} />
          </button>
          <button className="print-button" onClick={handleNewInvoice}>
            <Icon name="plus" size={16} /> New Invoice
          </button>
        </>
      }
    >
      <main className="saas-shell">
        <div className="page-intro">
          <div>
            <p className="eyebrow">WORKSPACE DASHBOARD</p>
            <h1>{workspace.name}</h1>
            <p className="muted">Live Supabase workspace · Track revenue, clients, team roles, and PDF invoices.</p>
          </div>
          <span className="step-pill">{usage.plan.name}</span>
        </div>

        <KpiGrid items={kpis} columns={4} />

        <div className="saas-subnav">
          <NavLink to={`/w/${workspaceId}/invoices`} end className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="document" size={15} /> Invoices ({invoices.length})
          </NavLink>
          <NavLink to={`/w/${workspaceId}/clients`} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="building" size={15} /> Clients ({clients.length})
          </NavLink>
          <NavLink to={`/w/${workspaceId}/team`} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="users" size={15} /> Team & Roles ({members.length})
          </NavLink>
          <NavLink to={`/w/${workspaceId}/plan`} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name="creditCard" size={15} /> Plan & Usage
          </NavLink>
        </div>

        {limitError && (
          <div className="limit-banner">
            <span><Icon name="alertCircle" size={15} /> {limitError}</span>
            <button onClick={() => navigate(`/w/${workspaceId}/plan`)}>Upgrade Plan</button>
          </div>
        )}

        <Outlet
          context={{
            user,
            workspace,
            setWorkspace,
            invoices,
            setInvoices,
            clients,
            setClients,
            members,
            setMembers,
            plans,
            usage,
            loading,
            refreshAll,
            setLimitError,
          }}
        />
      </main>

      {settingsOpen && (
        <SettingsModal
          section="business"
          business={workspace.business || {}}
          client={{ name: '', email: '', address: '' }}
          meta={{ number: '', date: '', due: '', currency: 'INR' }}
          logo={workspace.logo}
          onLogo={onLogo}
          updateBusiness={updateBusiness}
          updateClient={() => () => {}}
          updateMeta={() => () => {}}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </AppShellLayout>
  )
}
