import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import './styles.css'
import LoginPage from './components/LoginPage'
import PublicInvoicePage from './components/PublicInvoicePage'
import SuperAdminLayout from './pages/super-admin/SuperAdminLayout'
import WorkspacesPage from './pages/super-admin/WorkspacesPage'
import BillingPlansPage from './pages/super-admin/BillingPlansPage'
import WorkspaceLayout from './pages/workspace/WorkspaceLayout'
import InvoicesListPage from './pages/workspace/InvoicesListPage'
import ClientsPage from './pages/workspace/ClientsPage'
import TeamPage from './pages/workspace/TeamPage'
import PlanUsagePage from './pages/workspace/PlanUsagePage'
import InvoiceEditorPage from './pages/workspace/InvoiceEditorPage'
import { supabase } from './lib/supabase'
import { getCurrentUserContext, signOutSupabase } from './saasStore'

function App() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    let active = true
    getCurrentUserContext().then((ctx) => {
      if (active) {
        setUser(ctx)
        setBooting(false)
      }
    })
    const { data: listener } = supabase?.auth.onAuthStateChange(async (event) => {
      if (event === 'SIGNED_OUT') setUser(null)
      else if (event === 'SIGNED_IN') setUser(await getCurrentUserContext())
    }) || { data: null }
    return () => {
      active = false
      listener?.subscription?.unsubscribe()
    }
  }, [])

  const handleLogin = (nextUser) => {
    setUser(nextUser)
    navigate(nextUser.role === 'super_admin' ? '/super-admin/workspaces' : `/w/${nextUser.workspaceId}/invoices`)
  }

  const handleLogout = async () => {
    await signOutSupabase()
    setUser(null)
    navigate('/login')
  }

  if (booting) {
    return (
      <div className="login-page">
        <div className="login-card" style={{ textAlign: 'center' }}>
          <p className="muted">Connecting to Supabase…</p>
        </div>
      </div>
    )
  }

  const homePath = user
    ? user.role === 'super_admin'
      ? '/super-admin/workspaces'
      : `/w/${user.workspaceId}/invoices`
    : '/login'

  return (
    <Routes>
      <Route path="/public/invoice/:publicId" element={<PublicInvoicePage />} />
      {!user ? (
        <Route path="*" element={<LoginPage onLogin={handleLogin} />} />
      ) : (
        <>
          <Route
            path="/super-admin"
            element={user.role === 'super_admin' ? <SuperAdminLayout user={user} onLogout={handleLogout} /> : <Navigate to={homePath} replace />}
          >
            <Route index element={<Navigate to="workspaces" replace />} />
            <Route path="workspaces" element={<WorkspacesPage />} />
            <Route path="plans" element={<BillingPlansPage />} />
          </Route>

          <Route path="/w/:workspaceId" element={<WorkspaceLayout user={user} onLogout={handleLogout} />}>
            <Route index element={<Navigate to="invoices" replace />} />
            <Route path="invoices" element={<InvoicesListPage />} />
            <Route path="clients" element={<ClientsPage />} />
            <Route path="team" element={<TeamPage />} />
            <Route path="plan" element={<PlanUsagePage />} />
          </Route>

          <Route path="/w/:workspaceId/invoices/new" element={<InvoiceEditorPage user={user} activeTab="edit" onLogout={handleLogout} />} />
          <Route path="/w/:workspaceId/invoices/new/preview" element={<InvoiceEditorPage user={user} activeTab="preview" onLogout={handleLogout} />} />
          <Route path="/w/:workspaceId/invoices/:invoiceId" element={<InvoiceEditorPage user={user} activeTab="edit" onLogout={handleLogout} />} />
          <Route path="/w/:workspaceId/invoices/:invoiceId/preview" element={<InvoiceEditorPage user={user} activeTab="preview" onLogout={handleLogout} />} />

          <Route path="*" element={<Navigate to={homePath} replace />} />
        </>
      )}
    </Routes>
  )
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
