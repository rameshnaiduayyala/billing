import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import './styles.css'
import Icon from './components/Icon'
import EditorCard from './components/EditorCard'
import LineItemsEditor from './components/LineItemsEditor'
import InvoicePreview from './components/InvoicePreview'
import SettingsModal from './components/SettingsModal'
import ColumnManagerModal from './components/ColumnManagerModal'
import ExtraChargesEditor from './components/ExtraChargesEditor'
import AdvancePaymentsEditor from './components/AdvancePaymentsEditor'
import TemplatePicker from './components/TemplatePicker'
import NotesEditor from './components/NotesEditor'
import InvoiceOptionsEditor from './components/InvoiceOptionsEditor'
import LoginPage from './components/LoginPage'
import SuperAdminDashboard from './components/SuperAdminDashboard'
import WorkspaceInvoices from './components/WorkspaceInvoices'
import { lineAmount } from './calculations'
import {
  getInvoice,
  getSession,
  getWorkspace,
  saveInvoice,
  setSession,
  updateWorkspaceProfile,
} from './saasStore'
import html2pdf from 'html2pdf.js'

const currencySymbols = { INR: '₹' }
const moneyFor = (currency) => (n) =>
  `${currencySymbols[currency] || '$'}${Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

function InvoiceEditor({ user, activeTab = 'edit', onLogout }) {
  const { workspaceId, invoiceId } = useParams()
  const navigate = useNavigate()
  const [workspace, setWorkspace] = useState(() => getWorkspace(workspaceId))
  const [invoice, setInvoice] = useState(() => getInvoice(workspaceId, invoiceId))
  const [settingsSection, setSettingsSection] = useState(null)
  const [columnsOpen, setColumnsOpen] = useState(false)

  useEffect(() => {
    setWorkspace(getWorkspace(workspaceId))
    setInvoice(getInvoice(workspaceId, invoiceId))
  }, [workspaceId, invoiceId])

  useEffect(() => {
    if (workspace && invoice) {
      saveInvoice(workspaceId, invoice)
    }
  }, [workspaceId, workspace, invoice])

  if (!workspace || !invoice) {
    return <Navigate to={`/w/${workspaceId}/invoices`} replace />
  }

  const business = workspace.business || {}
  const logo = workspace.logo || null
  const { client, meta, columns, items, discount, calculationMode, charges, taxEnabled, advances, notes, options, template } = invoice

  const money = useMemo(() => moneyFor(meta.currency), [meta.currency])
  const subtotal = useMemo(() => items.reduce((sum, row) => sum + lineAmount(row, columns, calculationMode), 0), [items, columns, calculationMode])
  const chargesTotal = useMemo(() => charges.reduce((sum, charge) => sum + Number(charge.amount || 0), 0), [charges])
  const advancesTotal = useMemo(() => advances.reduce((sum, advance) => sum + Number(advance.amount || 0), 0), [advances])
  const taxableSubtotal = subtotal + chargesTotal
  const tax = taxEnabled ? taxableSubtotal * (Number.parseFloat(business.tax || 0) / 100) : 0
  const grandTotal = taxableSubtotal + tax - Number(discount || 0)
  const total = grandTotal - advancesTotal

  const patchInvoice = (patch) => setInvoice((old) => ({ ...old, ...patch }))
  const updateClient = (key) => (value) => setInvoice((old) => ({ ...old, client: { ...old.client, [key]: value } }))
  const updateMeta = (key) => (value) => setInvoice((old) => ({ ...old, meta: { ...old.meta, [key]: value } }))
  const updateOption = (key) => (value) => setInvoice((old) => ({ ...old, options: { ...old.options, [key]: value } }))

  const updateBusiness = (key) => (value) => {
    const nextBusiness = { ...business, [key]: value }
    const updated = updateWorkspaceProfile(workspaceId, { business: nextBusiness })
    setWorkspace(updated)
  }

  const onLogo = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    const updated = updateWorkspaceProfile(workspaceId, { logo: dataUrl })
    setWorkspace(updated)
  }

  const updateItem = (id, key, value) => patchInvoice({ items: items.map((row) => (row.id === id ? { ...row, [key]: value } : row)) })
  const addItem = () => patchInvoice({ items: [...items, { id: Date.now(), item: 'New plant or service', qty: 1, rate: 0, amount: 0 }] })
  const addCharge = () => patchInvoice({ charges: [...charges, { id: Date.now(), label: 'Transport charges', amount: 0 }] })
  const updateCharge = (id, key, value) => patchInvoice({ charges: charges.map((c) => (c.id === id ? { ...c, [key]: value } : c)) })
  const addAdvance = () => patchInvoice({ advances: [...advances, { id: Date.now(), date: new Date().toISOString().slice(0, 10), details: 'Advance received', amount: 0 }] })
  const updateAdvance = (id, key, value) => patchInvoice({ advances: advances.map((a) => (a.id === id ? { ...a, [key]: value } : a)) })

  const addColumn = () => {
    const label = window.prompt('Name your new invoice column', 'Notes')
    if (!label?.trim()) return
    patchInvoice({ columns: [...columns, { id: `custom-${Date.now()}`, label: label.trim(), type: 'text', width: 'medium' }] })
  }
  const renameColumn = (column) => {
    const next = window.prompt('Rename this column', column.label)
    if (next?.trim()) patchInvoice({ columns: columns.map((item) => (item.id === column.id ? { ...item, label: next.trim() } : item)) })
  }
  const removeColumn = (id) => {
    if (columns.length <= 1 || ['item', 'qty', 'rate'].includes(id)) return
    patchInvoice({ columns: columns.filter((column) => column.id !== id) })
  }

  const downloadPdf = () => {
    navigate(`/w/${workspaceId}/invoices/${invoiceId}/preview`)
    window.setTimeout(() => {
      const el = document.getElementById('invoice-preview')
      if (!el) return
      html2pdf()
        .set({
          margin: 0,
          filename: `${meta.number || 'invoice'}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .from(el)
        .save()
    }, 180)
  }

  return (
    <div className="min-h-screen bg-[#f5f7f2] text-ink">
      {user.role === 'super_admin' && (
        <div className="impersonation-bar">
          <span>
            <Icon name="shield" size={14} /> Viewing <strong>{workspace.name}</strong> as Super Admin
          </span>
          <button onClick={() => navigate('/super-admin')}>
            <Icon name="arrowLeft" size={14} /> Back to Super Admin
          </button>
        </div>
      )}

      <header className="topbar">
        <div className="brand">
          <button className="back-invoices-btn" onClick={() => navigate(`/w/${workspaceId}/invoices`)} title="Back to invoices">
            <Icon name="arrowLeft" size={15} /> Invoices
          </button>
          <span className="brand-mark"><Icon name="leaf" size={20} /></span>
          <span>Invoice Generator</span>
          <span className="role-pill">{workspace.name}</span>
        </div>
        <div className="top-actions">
          <span className="saved"><i /> Saved</span>
          <button className="icon-button" aria-label="Open business settings" onClick={() => setSettingsSection('all')}><Icon name="settings" size={18} /></button>
          <button className="icon-button" aria-label="Sign out" title={`Sign out (${user.email})`} onClick={onLogout}><Icon name="logOut" size={17} /></button>
          <button className="print-button" onClick={downloadPdf}><Icon name="download" size={16} /> Download PDF</button>
        </div>
      </header>

      <div className="workspace-tabs" role="tablist" aria-label="Invoice workspace">
        <button className={activeTab === 'edit' ? 'active' : ''} onClick={() => navigate(`/w/${workspaceId}/invoices/${invoiceId}`)} role="tab" aria-selected={activeTab === 'edit'}>
          <span className="tab-number">01</span><strong>Edit invoice</strong>
        </button>
        <button className={activeTab === 'preview' ? 'active' : ''} onClick={() => navigate(`/w/${workspaceId}/invoices/${invoiceId}/preview`)} role="tab" aria-selected={activeTab === 'preview'}>
          <span className="tab-number">02</span><strong>Preview invoice</strong>
        </button>
      </div>

      <main className={`app-shell ${activeTab === 'preview' ? 'preview-mode' : 'edit-mode'}`}>
        {activeTab === 'edit' ? (
          <section className="editor-column">
            <div className="page-intro"><h1>Line items</h1></div>
            <div className="edit-shortcuts">
              <button onClick={() => setSettingsSection('business')}><span className="shortcut-icon"><Icon name="leaf" size={16} /></span><span><strong>Your business</strong><small>{business.name || 'Add nursery details'}</small></span><b><Icon name="chevronRight" size={16} /></b></button>
              <button onClick={() => setSettingsSection('client')}><span className="shortcut-icon"><Icon name="user" size={16} /></span><span><strong>Bill to</strong><small>{client.name || 'Add client details'}</small></span><b><Icon name="chevronRight" size={16} /></b></button>
              <button onClick={() => setSettingsSection('details')}><span className="shortcut-icon"><Icon name="clock" size={16} /></span><span><strong>Invoice details</strong><small>{meta.number} · {meta.currency}</small></span><b><Icon name="chevronRight" size={16} /></b></button>
            </div>
            <EditorCard title="Line items" className="items-card" action={<button className="text-button" onClick={() => setColumnsOpen(true)}><Icon name="settings" size={14} /> Manage columns</button>}>
              <LineItemsEditor columns={columns} items={items} subtotal={subtotal} discount={discount} calculationMode={calculationMode} taxRate={business.tax} onCalculationMode={(val) => patchInvoice({ calculationMode: val })} onDiscount={(val) => patchInvoice({ discount: val })} onAddItem={addItem} onAddColumn={addColumn} onRenameColumn={renameColumn} onRemoveColumn={removeColumn} onUpdateItem={updateItem} onDeleteItem={(id) => patchInvoice({ items: items.filter((item) => item.id !== id) })} money={money} />
            </EditorCard>
            <EditorCard title="Extra charges"><ExtraChargesEditor charges={charges} onUpdate={updateCharge} onAdd={addCharge} onDelete={(id) => patchInvoice({ charges: charges.filter((charge) => charge.id !== id) })} money={money} /></EditorCard>
            <EditorCard title="Advance payments"><AdvancePaymentsEditor advances={advances} onUpdate={updateAdvance} onAdd={addAdvance} onDelete={(id) => patchInvoice({ advances: advances.filter((advance) => advance.id !== id) })} money={money} /></EditorCard>
            <EditorCard title="Notes"><NotesEditor value={notes} onChange={(val) => patchInvoice({ notes: val })} /></EditorCard>
            <EditorCard title="Invoice options"><InvoiceOptionsEditor options={options} update={updateOption} /></EditorCard>
          </section>
        ) : (
          <aside className="preview-column">
            <TemplatePicker value={template} onChange={(val) => patchInvoice({ template: val })} />
            <div className="preview-label"><span>LIVE PREVIEW</span><span>A4 · {meta.currency}</span></div>
            <InvoicePreview business={business} client={client} meta={meta} columns={columns} items={items} logo={logo} charges={charges} advances={advances} notes={notes} options={options} subtotal={subtotal} chargesTotal={chargesTotal} advancesTotal={advancesTotal} grandTotal={grandTotal} tax={tax} taxEnabled={taxEnabled} discount={discount} total={total} money={money} calculationMode={calculationMode} template={template} />
            <p className="preview-hint"><span>TIP</span> Your invoice is ready to share. Print it or save as a PDF.</p>
          </aside>
        )}
      </main>

      {activeTab === 'edit' && (
        <div className="invoice-summary-bar">
          <div className="summary-brand"><span className="summary-leaf"><Icon name="leaf" size={15} /></span><div><strong>Invoice total</strong><small>{meta.number} · {meta.currency}</small></div></div>
          <div className="summary-stats"><span><b>{items.length}</b> item{items.length === 1 ? '' : 's'}</span><span><b>{charges.length}</b> charge{charges.length === 1 ? '' : 's'}</span>{advancesTotal > 0 && <span>Advance <b>−{money(advancesTotal)}</b></span>}{taxEnabled && <span>Tax <b>{money(tax)}</b></span>}{Number(discount) > 0 && <span>Discount <b>−{money(discount)}</b></span>}</div>
          <div className="summary-total"><small>Total due</small><strong>{money(total)}</strong></div>
          <button className="summary-preview" onClick={() => navigate(`/w/${workspaceId}/invoices/${invoiceId}/preview`)}>Preview invoice <Icon name="arrowRight" size={15} /></button>
        </div>
      )}

      {settingsSection && <SettingsModal section={settingsSection} business={business} client={client} meta={meta} logo={logo} onLogo={onLogo} updateBusiness={updateBusiness} updateClient={updateClient} updateMeta={updateMeta} onClose={() => setSettingsSection(null)} />}
      {columnsOpen && (
        <ColumnManagerModal
          columns={columns}
          taxEnabled={taxEnabled}
          onSave={(next, nextTaxEnabled) => {
            const normalized = nextTaxEnabled
              ? (next.some((column) => column.id === 'tax') ? next : [...next, { id: 'tax', label: 'Tax', type: 'tax', width: 'medium' }])
              : next.filter((column) => column.id !== 'tax')
            patchInvoice({ columns: normalized, taxEnabled: nextTaxEnabled })
            setColumnsOpen(false)
          }}
          onClose={() => setColumnsOpen(false)}
        />
      )}
    </div>
  )
}

function WorkspaceInvoicesPage({ user, onLogout }) {
  const { workspaceId } = useParams()
  const navigate = useNavigate()
  const [workspace, setWorkspace] = useState(() => getWorkspace(workspaceId))
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    setWorkspace(getWorkspace(workspaceId))
  }, [workspaceId])

  if (!workspace) {
    return <Navigate to={user.role === 'super_admin' ? '/super-admin' : '/login'} replace />
  }
  if (user.role === 'admin' && user.workspaceId !== workspaceId) {
    return <Navigate to={`/w/${user.workspaceId}/invoices`} replace />
  }

  const updateBusiness = (key) => (value) => {
    const nextBusiness = { ...(workspace.business || {}), [key]: value }
    setWorkspace(updateWorkspaceProfile(workspaceId, { business: nextBusiness }))
  }
  const onLogo = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setWorkspace(updateWorkspaceProfile(workspaceId, { logo: dataUrl }))
  }

  return (
    <>
      <WorkspaceInvoices
        user={user}
        workspace={workspace}
        onOpenInvoice={(invId) => navigate(`/w/${workspaceId}/invoices/${invId}`)}
        onPreviewInvoice={(invId) => navigate(`/w/${workspaceId}/invoices/${invId}/preview`)}
        onOpenSettings={() => setSettingsOpen(true)}
        onBackToSuperAdmin={() => navigate('/super-admin')}
        onLogout={onLogout}
      />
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
    </>
  )
}

function App() {
  const navigate = useNavigate()
  const [user, setUser] = useState(() => getSession())

  const handleLogin = (nextUser) => {
    setSession(nextUser)
    setUser(nextUser)
    navigate(nextUser.role === 'super_admin' ? '/super-admin' : `/w/${nextUser.workspaceId}/invoices`)
  }

  const handleLogout = () => {
    setSession(null)
    setUser(null)
    navigate('/login')
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />
  }

  const homePath = user.role === 'super_admin' ? '/super-admin' : `/w/${user.workspaceId}/invoices`

  return (
    <Routes>
      <Route
        path="/super-admin"
        element={
          user.role === 'super_admin' ? (
            <SuperAdminDashboard
              user={user}
              onOpenWorkspace={(wsId) => navigate(`/w/${wsId}/invoices`)}
              onLogout={handleLogout}
            />
          ) : (
            <Navigate to={homePath} replace />
          )
        }
      />
      <Route path="/w/:workspaceId/invoices" element={<WorkspaceInvoicesPage user={user} onLogout={handleLogout} />} />
      <Route path="/w/:workspaceId/invoices/:invoiceId" element={<InvoiceEditor user={user} activeTab="edit" onLogout={handleLogout} />} />
      <Route path="/w/:workspaceId/invoices/:invoiceId/preview" element={<InvoiceEditor user={user} activeTab="preview" onLogout={handleLogout} />} />
      <Route path="*" element={<Navigate to={homePath} replace />} />
    </Routes>
  )
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
)
