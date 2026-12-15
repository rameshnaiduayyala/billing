import React, { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import DownloadInvoiceButton from '../../components/DownloadInvoiceButton'
import AppShellLayout from '../../layouts/AppShellLayout'
import Icon from '../../components/Icon'
import EditorCard from '../../components/EditorCard'
import LineItemsEditor from '../../components/LineItemsEditor'
import InvoicePreview from '../../components/InvoicePreview'
import SettingsModal from '../../components/SettingsModal'
import ColumnManagerModal from '../../components/ColumnManagerModal'
import ExtraChargesEditor from '../../components/ExtraChargesEditor'
import AdvancePaymentsEditor from '../../components/AdvancePaymentsEditor'
import TemplatePicker from '../../components/TemplatePicker'
import NotesEditor from '../../components/NotesEditor'
import InvoiceOptionsEditor from '../../components/InvoiceOptionsEditor'
import SendEmailModal from '../../components/SendEmailModal'
import { lineAmount } from '../../calculations'
import {
  defaultColumns,
  getInvoice,
  getWorkspace,
  insertInvoice,
  listClients,
  listInvoices,
  recordInvoiceEmailSent,
  saveInvoice,
  updateWorkspaceProfile,
} from '../../saasStore'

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

export default function InvoiceEditorPage({ user, activeTab = 'edit', onLogout }) {
  const { workspaceId, invoiceId = 'new' } = useParams()
  const isNew = invoiceId === 'new'
  const navigate = useNavigate()
  const [workspace, setWorkspace] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savingState, setSavingState] = useState(isNew ? 'Unsaved' : 'Saved')
  const [settingsSection, setSettingsSection] = useState(null)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [emailOpen, setEmailOpen] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [savedClients, setSavedClients] = useState([])

  useEffect(() => {
    let active = true
    setLoading(true)
    if (isNew) {
      Promise.all([getWorkspace(workspaceId), listInvoices(workspaceId), listClients(workspaceId)]).then(
        ([ws, invList, cls]) => {
          if (!active) return
          const nextNum = String((invList?.length || 0) + 1).padStart(3, '0')
          const todayDisplay = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date())
          setWorkspace(ws)
          setInvoice({
            id: 'new',
            publicId: null,
            status: 'draft',
            client: { name: '', email: '', address: '' },
            meta: {
              number: `INV-${new Date().getFullYear()}-${nextNum}`,
              date: todayDisplay,
              issueDateRaw: new Date().toISOString().slice(0, 10),
              due: 'Due on receipt',
              currency: 'INR',
            },
            columns: defaultColumns.map((c) => ({ ...c })),
            items: [{ id: Date.now(), item: 'Service or product', qty: 1, rate: 0 }],
            discount: 0,
            calculationMode: 'automatic',
            charges: [],
            taxEnabled: false,
            advances: [],
            notes: '',
            options: { showBank: false, showSignature: false, showStamp: false, bankName: '', accountNumber: '', ifsc: '', branch: '', terms: '' },
            template: 'forest',
          })
          setSavedClients(cls)
          setSavingState('Unsaved')
          setLoading(false)
        }
      )
    } else {
      Promise.all([getWorkspace(workspaceId), getInvoice(workspaceId, invoiceId), listClients(workspaceId)]).then(
        ([ws, inv, cls]) => {
          if (!active) return
          setWorkspace(ws)
          setInvoice(inv)
          setSavedClients(cls)
          setSavingState('Saved')
          setLoading(false)
        }
      )
    }
    return () => {
      active = false
    }
  }, [workspaceId, invoiceId, isNew])

  const business = workspace?.business || {}
  const logo = workspace?.logo || null
  const client = invoice?.client || { name: '', email: '', address: '' }
  const meta = invoice?.meta || { number: '', date: '', due: '', currency: 'INR' }
  const columns = invoice?.columns || []
  const items = invoice?.items || []
  const discount = invoice?.discount || 0
  const calculationMode = invoice?.calculationMode || 'automatic'
  const charges = invoice?.charges || []
  const taxEnabled = Boolean(invoice?.taxEnabled)
  const advances = invoice?.advances || []
  const notes = invoice?.notes || ''
  const options = invoice?.options || {}
  const template = invoice?.template || 'forest'

  const money = useMemo(() => moneyFor(meta.currency), [meta.currency])
  const subtotal = useMemo(() => items.reduce((sum, row) => sum + lineAmount(row, columns, calculationMode), 0), [items, columns, calculationMode])
  const chargesTotal = useMemo(() => charges.reduce((sum, charge) => sum + Number(charge.amount || 0), 0), [charges])
  const advancesTotal = useMemo(() => advances.reduce((sum, advance) => sum + Number(advance.amount || 0), 0), [advances])
  const taxableSubtotal = subtotal + chargesTotal
  const tax = taxEnabled ? taxableSubtotal * (Number.parseFloat(business.tax || 0) / 100) : 0
  const grandTotal = taxableSubtotal + tax - Number(discount || 0)
  const total = grandTotal - advancesTotal

  if (loading) {
    return (
      <div className="login-page">
        <div className="login-card" style={{ textAlign: 'center' }}>
          <p className="muted">Loading invoice from Supabase…</p>
        </div>
      </div>
    )
  }

  if (!workspace || !invoice) {
    return <Navigate to={`/w/${workspaceId}/invoices`} replace />
  }

  const patchInvoice = (patch) => {
    setSavingState('Unsaved')
    setInvoice((old) => ({ ...old, ...patch }))
  }
  const updateClient = (key) => (value) => {
    setSavingState('Unsaved')
    setInvoice((old) => ({ ...old, client: { ...old.client, [key]: value } }))
  }
  const updateMeta = (key) => (value) => {
    setSavingState('Unsaved')
    setInvoice((old) => ({ ...old, meta: { ...old.meta, [key]: value } }))
  }
  const updateOption = (key) => (value) => {
    setSavingState('Unsaved')
    setInvoice((old) => ({ ...old, options: { ...old.options, [key]: value } }))
  }

  const handleSave = async () => {
    if (!invoice) return null
    setSavingState('Saving…')
    if (invoice.id === 'new') {
      const res = await insertInvoice(workspaceId, invoice)
      if (res.error || !res.invoice) {
        setSavingState('Unsaved')
        window.alert(res.error || 'Could not save invoice.')
        return null
      }
      setInvoice(res.invoice)
      setSavingState('Saved')
      navigate(`/w/${workspaceId}/invoices/${res.invoice.id}${activeTab === 'preview' ? '/preview' : ''}`, { replace: true })
      return res.invoice
    }
    await saveInvoice(workspaceId, invoice)
    setSavingState('Saved')
    return invoice
  }

  const updateBusiness = (key) => async (value) => {
    const nextBusiness = { ...business, [key]: value }
    setWorkspace((old) => ({ ...old, business: nextBusiness, name: nextBusiness.name || old.name }))
    await updateWorkspaceProfile(workspaceId, { business: nextBusiness })
  }

  const onLogo = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const dataUrl = await fileToDataUrl(file)
    setWorkspace((old) => ({ ...old, logo: dataUrl }))
    await updateWorkspaceProfile(workspaceId, { business, logo: dataUrl })
  }

  const updateItem = (id, key, value) => patchInvoice({ items: items.map((row) => (row.id === id ? { ...row, [key]: value } : row)) })
  const reorderItems = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return
    const fromIdx = items.findIndex((r) => r.id === fromId)
    const toIdx = items.findIndex((r) => r.id === toId)
    if (fromIdx === -1 || toIdx === -1) return
    const next = [...items]
    const [moved] = next.splice(fromIdx, 1)
    next.splice(toIdx, 0, moved)
    patchInvoice({ items: next })
  }
  const addItem = (afterId = null) => {
    const newRow = { id: Date.now(), item: 'New plant or service', qty: 1, rate: 0, amount: 0 }
    if (afterId === '__first__') {
      patchInvoice({ items: [newRow, ...items] })
      return
    }
    if (!afterId) {
      patchInvoice({ items: [...items, newRow] })
      return
    }
    const idx = items.findIndex((row) => row.id === afterId)
    if (idx === -1) {
      patchInvoice({ items: [...items, newRow] })
      return
    }
    const next = [...items]
    next.splice(idx + 1, 0, newRow)
    patchInvoice({ items: next })
  }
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
    if (columns.length <= 1 || ['item', 'tax'].includes(id)) return
    patchInvoice({ columns: columns.filter((column) => column.id !== id) })
  }


  return (
    <AppShellLayout
      user={user}
      workspaceName={workspace.name}
      roleLabel={workspace.name}
      shellClass="min-h-screen bg-[#f5f7f2] text-ink"
      leftSlot={
        <button className="back-invoices-btn" onClick={() => navigate(`/w/${workspaceId}/invoices`)} title="Back to invoices">
          <Icon name="arrowLeft" size={15} /> Invoices
        </button>
      }
      actionsSlot={
        <>
          <span className={`saved ${savingState === 'Unsaved' ? 'unsaved' : ''}`}><i /> {savingState}</span>
          <select
            className={`status-select ${invoice.status === 'sent' ? 'issued' : invoice.status || 'draft'}`}
            value={invoice.status || 'draft'}
            onChange={(e) => patchInvoice({ status: e.target.value })}
            aria-label="Invoice status"
          >
            <option value="draft">Draft</option>
            <option value="saved">Saved</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button className="save-button" onClick={handleSave} disabled={savingState === 'Saving…'}>
            <Icon name="checkCircle" size={15} /> {savingState === 'Saving…' ? 'Saving…' : 'Save'}
          </button>
          <button
            className="icon-button"
            aria-label="Copy public invoice link"
            title={invoice.publicId ? 'Copy public invoice link' : 'Save invoice first to get a public link'}
            onClick={async () => {
              let target = invoice
              if (target.id === 'new' || !target.publicId) {
                target = await handleSave()
                if (!target?.publicId) return
              }
              navigator.clipboard?.writeText(`${window.location.origin}/public/invoice/${target.publicId}`)
              setCopiedLink(true)
              window.setTimeout(() => setCopiedLink(false), 2000)
            }}
          >
            <Icon name={copiedLink ? 'checkCircle' : 'share'} size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Send invoice by email"
            title="Send invoice by email"
            onClick={async () => {
              if (invoice.id === 'new') {
                const saved = await handleSave()
                if (!saved) return
              }
              setEmailOpen(true)
            }}
          >
            <Icon name="send" size={17} />
          </button>
          <button className="icon-button" aria-label="Open business settings" onClick={() => setSettingsSection('all')}><Icon name="settings" size={18} /></button>
          <button className="icon-button" aria-label="Sign out" title={`Sign out (${user.email})`} onClick={onLogout}><Icon name="logOut" size={17} /></button>
          <DownloadInvoiceButton number={meta.number} />
        </>
      }
    >
      <div className="workspace-tabs" role="tablist" aria-label="Invoice workspace">
        <button className={activeTab === 'edit' ? 'active' : ''} onClick={() => navigate(`/w/${workspaceId}/invoices/${invoiceId}`)} role="tab" aria-selected={activeTab === 'edit'}>
          <span className="tab-number">01</span><strong>Edit invoice</strong>
        </button>
        <button className={activeTab === 'preview' ? 'active' : ''} onClick={() => navigate(`/w/${workspaceId}/invoices/${invoiceId}/preview`)} role="tab" aria-selected={activeTab === 'preview'}>
          <span className="tab-number">02</span><strong>Preview invoice</strong>
        </button>
      </div>

      <main className={`app-shell ${activeTab === 'preview' ? 'preview-mode' : 'edit-mode'}`}>
        {activeTab === 'edit' && (
          <section className="editor-column">
            <div className="page-intro"><h1>Line items</h1></div>
            <div className="edit-shortcuts">
              <button onClick={() => setSettingsSection('business')}><span className="shortcut-icon"><Icon name="leaf" size={16} /></span><span><strong>Your business</strong><small>{business.name || 'Add nursery details'}</small></span><b><Icon name="chevronRight" size={16} /></b></button>
              <button onClick={() => setSettingsSection('client')}><span className="shortcut-icon"><Icon name="user" size={16} /></span><span><strong>Bill to</strong><small>{client.name || 'Add client details'}</small></span><b><Icon name="chevronRight" size={16} /></b></button>
              <button onClick={() => setSettingsSection('details')}><span className="shortcut-icon"><Icon name="clock" size={16} /></span><span><strong>Invoice details</strong><small>{meta.number} · {meta.currency}</small></span><b><Icon name="chevronRight" size={16} /></b></button>
            </div>
            <EditorCard title="Line items" className="items-card" action={<button className="text-button" onClick={() => setColumnsOpen(true)}><Icon name="settings" size={14} /> Manage columns</button>}>
              <LineItemsEditor columns={columns} items={items} subtotal={subtotal} discount={discount} calculationMode={calculationMode} taxRate={business.tax} onCalculationMode={(val) => patchInvoice({ calculationMode: val })} onDiscount={(val) => patchInvoice({ discount: val })} onAddItem={addItem} onAddColumn={addColumn} onRenameColumn={renameColumn} onRemoveColumn={removeColumn} onUpdateItem={updateItem} onReorderItems={reorderItems} onDeleteItem={(id) => patchInvoice({ items: items.filter((item) => item.id !== id) })} money={money} />
            </EditorCard>
            <EditorCard title="Extra charges"><ExtraChargesEditor charges={charges} onUpdate={updateCharge} onAdd={addCharge} onDelete={(id) => patchInvoice({ charges: charges.filter((charge) => charge.id !== id) })} money={money} /></EditorCard>
            <EditorCard title="Advance payments"><AdvancePaymentsEditor advances={advances} onUpdate={updateAdvance} onAdd={addAdvance} onDelete={(id) => patchInvoice({ advances: advances.filter((advance) => advance.id !== id) })} money={money} /></EditorCard>
            <EditorCard title="Notes"><NotesEditor value={notes} onChange={(val) => patchInvoice({ notes: val })} /></EditorCard>
            <EditorCard title="Invoice options"><InvoiceOptionsEditor options={options} update={updateOption} /></EditorCard>
          </section>
        )}
          <aside className={activeTab === 'preview' ? 'preview-column' : 'hidden'}>
            <TemplatePicker value={template} onChange={(val) => patchInvoice({ template: val })} />
            <div className="preview-label"><span>LIVE PREVIEW</span><span>A4 · {meta.currency}</span></div>
            <InvoicePreview business={business} client={client} meta={meta} columns={columns} items={items} logo={logo} charges={charges} advances={advances} notes={notes} options={options} subtotal={subtotal} chargesTotal={chargesTotal} advancesTotal={advancesTotal} grandTotal={grandTotal} tax={tax} taxEnabled={taxEnabled} discount={discount} total={total} money={money} calculationMode={calculationMode} template={template} />
            <p className="preview-hint"><span>TIP</span> Your invoice is ready to share. Print it or save as a PDF.</p>
          </aside>
      </main>

      {activeTab === 'edit' && (
        <div className="invoice-summary-bar">
          <div className="summary-brand"><span className="summary-leaf"><Icon name="leaf" size={15} /></span><div><strong>Invoice total</strong><small>{meta.number} · {meta.currency}</small></div></div>
          <div className="summary-stats"><span><b>{items.length}</b> item{items.length === 1 ? '' : 's'}</span><span><b>{charges.length}</b> charge{charges.length === 1 ? '' : 's'}</span>{advancesTotal > 0 && <span>Advance <b>−{money(advancesTotal)}</b></span>}{taxEnabled && <span>Tax <b>{money(tax)}</b></span>}{Number(discount) > 0 && <span>Discount <b>−{money(discount)}</b></span>}</div>
          <div className="summary-total"><small>Total due</small><strong>{money(total)}</strong></div>
          <button className="summary-preview" onClick={() => navigate(`/w/${workspaceId}/invoices/${invoiceId}/preview`)}>Preview invoice <Icon name="arrowRight" size={15} /></button>
        </div>
      )}

      {settingsSection && (
        <SettingsModal
          section={settingsSection}
          business={business}
          client={client}
          meta={meta}
          logo={logo}
          onLogo={onLogo}
          updateBusiness={updateBusiness}
          updateClient={updateClient}
          updateMeta={updateMeta}
          status={invoice.status}
          onStatus={(val) => patchInvoice({ status: val })}
          savedClients={savedClients}
          onSelectClient={(c) => patchInvoice({ client: { name: c.name, email: c.email || '', address: c.address || '' } })}
          onClose={() => setSettingsSection(null)}
        />
      )}
      {emailOpen && (
        <SendEmailModal
          invoice={invoice}
          business={business}
          onSend={async () => {
            const updated = await recordInvoiceEmailSent(workspaceId, invoiceId)
            if (updated) setInvoice(updated)
          }}
          onClose={() => setEmailOpen(false)}
        />
      )}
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
    </AppShellLayout>
  )
}
