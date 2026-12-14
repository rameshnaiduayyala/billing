import React, { useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom'
import './styles.css'
import Icon from './components/Icon'
import Field, { SelectField } from './components/Field'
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
import AuthGate from './components/AuthGate'
import LoginPage from './components/LoginPage'
import AdminPage from './components/AdminPage'
import { lineAmount } from './calculations'
import html2pdf from 'html2pdf.js'

const initialColumns = [{ id: 'item', label: 'Item / service', type: 'text', width: 'wide' }, { id: 'qty', label: 'Quantity', type: 'number', width: 'small' }, { id: 'rate', label: 'Rate', type: 'number', width: 'medium' }]
const initialItems = [{ id: 1, item: 'Monstera Deliciosa', qty: 2, rate: 28 }, { id: 2, item: 'Ceramic Planter — Sand', qty: 1, rate: 34 }]
const currencySymbols = { INR: '₹' }
const moneyFor = (currency) => (n) => `${currencySymbols[currency] || '$'}${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const today = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date())

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('greenleaf_auth_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [business, setBusiness] = useState({ name: '', contact: '', address: '', email: '', phone: '', tax: '0%' })
  const [client, setClient] = useState({ name: 'Avery & Co.', address: '1804 N Williams Ave\nPortland, OR 97227', email: 'avery@averyandco.com' })
  const [meta, setMeta] = useState({ number: 'INV-2024-018', date: today, due: 'Due on receipt', currency: 'INR' })
  const [columns, setColumns] = useState(initialColumns)
  const [items, setItems] = useState(initialItems)
  const [discount, setDiscount] = useState(0)
  const [calculationMode, setCalculationMode] = useState('automatic')
  const [charges, setCharges] = useState([])
  const [taxEnabled, setTaxEnabled] = useState(false)
  const [advances, setAdvances] = useState([])
  const [notes, setNotes] = useState('')
  const [options, setOptions] = useState({ showBank: false, showSignature: false, showStamp: false, bankName: '', accountNumber: '', ifsc: '', branch: '', terms: '' })
  const [logo, setLogo] = useState(null)
  const activeTab = location.pathname === '/preview' ? 'preview' : 'edit'
  const [settingsSection, setSettingsSection] = useState(null)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [template, setTemplate] = useState('forest')
  const fileRef = useRef(null)
  const money = useMemo(() => moneyFor(meta.currency), [meta.currency])
  const subtotal = useMemo(() => items.reduce((sum, row) => sum + lineAmount(row, columns, calculationMode), 0), [items, columns, calculationMode])
  const chargesTotal = useMemo(() => charges.reduce((sum, charge) => sum + Number(charge.amount || 0), 0), [charges])
  const advancesTotal = useMemo(() => advances.reduce((sum, advance) => sum + Number(advance.amount || 0), 0), [advances])
  const taxableSubtotal = subtotal + chargesTotal
  const tax = taxEnabled ? taxableSubtotal * (Number.parseFloat(business.tax || 0) / 100) : 0
  const grandTotal = taxableSubtotal + tax - Number(discount || 0)
  const total = grandTotal - advancesTotal
  const update = (setter, key) => (value) => setter((old) => ({ ...old, [key]: value }))
  const updateItem = (id, key, value) => setItems((old) => old.map((row) => row.id === id ? { ...row, [key]: value } : row))
  const addItem = () => setItems((old) => [...old, { id: Date.now(), item: 'New plant or service', qty: 1, rate: 0, amount: 0 }])
  const addCharge = () => setCharges((old) => [...old, { id: Date.now(), label: 'Transport charges', amount: 0 }])
  const addAdvance = () => setAdvances((old) => [...old, { id: Date.now(), date: new Date().toISOString().slice(0, 10), details: 'Advance received', amount: 0 }])
  const updateAdvance = (id, key, value) => setAdvances((old) => old.map((advance) => advance.id === id ? { ...advance, [key]: value } : advance))
  const updateOption = (key) => (value) => setOptions((old) => ({ ...old, [key]: value }))
  const updateCharge = (id, key, value) => setCharges((old) => old.map((charge) => charge.id === id ? { ...charge, [key]: value } : charge))
  const addColumn = () => { const label = window.prompt('Name your new invoice column', 'Notes'); if (!label?.trim()) return; setColumns((old) => [...old, { id: `custom-${Date.now()}`, label: label.trim(), type: 'text', width: 'medium' }]) }
  const renameColumn = (column) => { const next = window.prompt('Rename this column', column.label); if (next?.trim()) setColumns((old) => old.map((item) => item.id === column.id ? { ...item, label: next.trim() } : item)) }
  const removeColumn = (id) => { if (columns.length <= 1 || ['item', 'qty', 'rate'].includes(id)) return; setColumns((old) => old.filter((column) => column.id !== id)) }
  const onLogo = (e) => { const file = e.target.files?.[0]; if (file) setLogo(URL.createObjectURL(file)) }
  const login = (nextUser) => {
    localStorage.setItem('greenleaf_auth_user', JSON.stringify(nextUser))
    setUser(nextUser)
    navigate('/')
  }
  const logout = () => {
    localStorage.removeItem('greenleaf_auth_user')
    setUser(null)
    navigate('/')
  }
  if (!user) return <LoginPage onLogin={login} />
  if (location.pathname === '/admin') return <AdminPage business={business} clients={[client]} onBack={() => navigate('/')} />
  const downloadPdf = () => {
    navigate('/preview')
    window.setTimeout(() => {
      const invoice = document.getElementById('invoice-preview')
      if (!invoice) return
      html2pdf().set({ margin: 0, filename: `${meta.number || 'invoice'}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(invoice).save()
    }, 180)
  }

  return <div className="min-h-screen bg-[#f5f7f2] text-ink">
    <header className="topbar"><div className="brand"><span className="brand-mark"><Icon name="leaf" size={20} /></span><span>Invoice Generator</span></div><div className="top-actions"><span className="saved"><i /> Saved</span><button className="admin-link" onClick={() => navigate('/admin')}>Admin</button><button className="icon-button" aria-label="Open business settings" onClick={() => setSettingsSection('all')}><Icon name="settings" size={18} /></button><button className="icon-button" aria-label="Sign out" title={`Sign out (${user.email})`} onClick={logout}><Icon name="logOut" size={17} /></button><button className="print-button" onClick={downloadPdf}><Icon name="download" size={16} /> Download PDF</button></div></header>
    <div className="workspace-tabs" role="tablist" aria-label="Invoice workspace"><button className={activeTab === 'edit' ? 'active' : ''} onClick={() => navigate('/')} role="tab" aria-selected={activeTab === 'edit'}><span className="tab-number">01</span><strong>Edit invoice</strong></button><button className={activeTab === 'preview' ? 'active' : ''} onClick={() => navigate('/preview')} role="tab" aria-selected={activeTab === 'preview'}><span className="tab-number">02</span><strong>Preview invoice</strong></button></div>
    <main className={`app-shell ${activeTab === 'preview' ? 'preview-mode' : 'edit-mode'}`}>
      {activeTab === 'edit' ? <section className="editor-column"><div className="page-intro"><h1>Line items</h1></div>
        <div className="edit-shortcuts"><button onClick={() => setSettingsSection('business')}><span className="shortcut-icon"><Icon name="leaf" size={16} /></span><span><strong>Your business</strong><small>{business.name || 'Add nursery details'}</small></span><b><Icon name="chevronRight" size={16} /></b></button><button onClick={() => setSettingsSection('client')}><span className="shortcut-icon"><Icon name="user" size={16} /></span><span><strong>Bill to</strong><small>{client.name || 'Add client details'}</small></span><b><Icon name="chevronRight" size={16} /></b></button><button onClick={() => setSettingsSection('details')}><span className="shortcut-icon"><Icon name="clock" size={16} /></span><span><strong>Invoice details</strong><small>{meta.number} · {meta.currency}</small></span><b><Icon name="chevronRight" size={16} /></b></button></div>
        <EditorCard title="Line items" className="items-card" action={<button className="text-button" onClick={() => setColumnsOpen(true)}><Icon name="settings" size={14} /> Manage columns</button>}><LineItemsEditor columns={columns} items={items} subtotal={subtotal} discount={discount} calculationMode={calculationMode} taxRate={business.tax} onCalculationMode={setCalculationMode} onDiscount={setDiscount} onAddItem={addItem} onAddColumn={addColumn} onRenameColumn={renameColumn} onRemoveColumn={removeColumn} onUpdateItem={updateItem} onDeleteItem={(id) => setItems((old) => old.filter((item) => item.id !== id))} money={money} /></EditorCard>
        <EditorCard title="Extra charges"><ExtraChargesEditor charges={charges} onUpdate={updateCharge} onAdd={addCharge} onDelete={(id) => setCharges((old) => old.filter((charge) => charge.id !== id))} money={money} /></EditorCard>
        <EditorCard title="Advance payments"><AdvancePaymentsEditor advances={advances} onUpdate={updateAdvance} onAdd={addAdvance} onDelete={(id) => setAdvances((old) => old.filter((advance) => advance.id !== id))} money={money} /></EditorCard>
        <EditorCard title="Notes"><NotesEditor value={notes} onChange={setNotes} /></EditorCard>
        <EditorCard title="Invoice options"><InvoiceOptionsEditor options={options} update={updateOption} /></EditorCard>
      </section> : <aside className="preview-column"><TemplatePicker value={template} onChange={setTemplate} /><div className="preview-label"><span>LIVE PREVIEW</span><span>A4 · {meta.currency}</span></div><InvoicePreview business={business} client={client} meta={meta} columns={columns} items={items} logo={logo} charges={charges} advances={advances} notes={notes} options={options} subtotal={subtotal} chargesTotal={chargesTotal} advancesTotal={advancesTotal} grandTotal={grandTotal} tax={tax} taxEnabled={taxEnabled} discount={discount} total={total} money={money} calculationMode={calculationMode} template={template} /><p className="preview-hint"><span>TIP</span> Your invoice is ready to share. Print it or save as a PDF.</p></aside>}
    </main>{activeTab === 'edit' && <div className="invoice-summary-bar"><div className="summary-brand"><span className="summary-leaf"><Icon name="leaf" size={15} /></span><div><strong>Invoice total</strong><small>{meta.number} · {meta.currency}</small></div></div><div className="summary-stats"><span><b>{items.length}</b> item{items.length === 1 ? '' : 's'}</span><span><b>{charges.length}</b> charge{charges.length === 1 ? '' : 's'}</span>{advancesTotal > 0 && <span>Advance <b>−{money(advancesTotal)}</b></span>}{taxEnabled && <span>Tax <b>{money(tax)}</b></span>}{Number(discount) > 0 && <span>Discount <b>−{money(discount)}</b></span>}</div><div className="summary-total"><small>Total due</small><strong>{money(total)}</strong></div><button className="summary-preview" onClick={() => navigate('/preview')}>Preview invoice <Icon name="arrowRight" size={15} /></button></div>}{settingsSection && <SettingsModal section={settingsSection} business={business} client={client} meta={meta} logo={logo} onLogo={onLogo} updateBusiness={(key) => update(setBusiness, key)} updateClient={(key) => update(setClient, key)} updateMeta={(key) => update(setMeta, key)} onClose={() => setSettingsSection(null)} />}{columnsOpen && <ColumnManagerModal columns={columns} taxEnabled={taxEnabled} onSave={(next, nextTaxEnabled) => { const normalized = nextTaxEnabled ? (next.some((column) => column.id === 'tax') ? next : [...next, { id: 'tax', label: 'Tax', type: 'tax', width: 'medium' }]) : next.filter((column) => column.id !== 'tax'); setColumns(normalized); setTaxEnabled(nextTaxEnabled); setColumnsOpen(false) }} onClose={() => setColumnsOpen(false)} />}
  </div>
}

createRoot(document.getElementById('root')).render(<BrowserRouter><AuthGate><App /></AuthGate></BrowserRouter>)
