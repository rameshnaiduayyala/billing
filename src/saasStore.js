const STORAGE_KEY = 'invoice_saas_db_v1'
const AUTH_KEY = 'invoice_saas_session_v1'

const today = () =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date())

export const defaultColumns = [
  { id: 'item', label: 'Item / service', type: 'text', width: 'wide' },
  { id: 'qty', label: 'Quantity', type: 'number', width: 'small' },
  { id: 'rate', label: 'Rate', type: 'number', width: 'medium' },
]

export function createBlankInvoice(numberSuffix = '001') {
  return {
    id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    status: 'draft',
    client: { name: '', address: '', email: '' },
    meta: { number: `INV-${new Date().getFullYear()}-${numberSuffix}`, date: today(), due: 'Net 30', currency: 'INR' },
    columns: defaultColumns.map((col) => ({ ...col })),
    items: [{ id: Date.now(), item: 'Service or product', qty: 1, rate: 0 }],
    discount: 0,
    calculationMode: 'automatic',
    charges: [],
    taxEnabled: false,
    advances: [],
    notes: '',
    options: { showBank: false, showSignature: false, showStamp: false, bankName: '', accountNumber: '', ifsc: '', branch: '', terms: '' },
    template: 'forest',
    updatedAt: new Date().toISOString(),
  }
}

function seedDatabase() {
  const sampleWorkspaceId = 'ws-greenleaf'
  const db = {
    users: [
      {
        id: 'usr-super-1',
        email: 'techrammy@gmail.com',
        password: '123456',
        name: 'Super Admin',
        role: 'super_admin',
        workspaceId: null,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'usr-admin-1',
        email: 'admin@greenleaf.com',
        password: 'demo1234',
        name: 'Avery Morgan',
        role: 'admin',
        workspaceId: sampleWorkspaceId,
        createdAt: new Date().toISOString(),
      },
    ],
    workspaces: [
      {
        id: sampleWorkspaceId,
        name: 'Greenleaf Nursery',
        status: 'active',
        createdAt: new Date().toISOString(),
        logo: null,
        business: {
          name: 'Greenleaf Nursery',
          contact: 'Avery Morgan',
          address: '142 Botanical Way\nBengaluru, KA 560001',
          email: 'billing@greenleaf.com',
          phone: '+91 98765 43210',
          tax: '18%',
        },
      },
    ],
    invoices: {
      [sampleWorkspaceId]: [
        {
          id: 'inv-sample-1',
          status: 'issued',
          client: { name: 'Avery & Co.', address: '1804 N Williams Ave\nPortland, OR 97227', email: 'avery@averyandco.com' },
          meta: { number: 'INV-2026-001', date: today(), due: 'Due on receipt', currency: 'INR' },
          columns: defaultColumns.map((col) => ({ ...col })),
          items: [
            { id: 1, item: 'Monstera Deliciosa', qty: 2, rate: 280 },
            { id: 2, item: 'Ceramic Planter — Sand', qty: 1, rate: 340 },
          ],
          discount: 0,
          calculationMode: 'automatic',
          charges: [],
          taxEnabled: false,
          advances: [],
          notes: 'Thank you for your business.',
          options: { showBank: false, showSignature: true, showStamp: true, bankName: '', accountNumber: '', ifsc: '', branch: '', terms: '' },
          template: 'forest',
          updatedAt: new Date().toISOString(),
        },
      ],
    },
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  return db
}

export function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedDatabase()
    const parsed = JSON.parse(raw)
    if (!parsed?.users || !parsed?.workspaces) return seedDatabase()
    return parsed
  } catch {
    return seedDatabase()
  }
}

function saveDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
}

export function getSession() {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setSession(session) {
  if (!session) {
    localStorage.removeItem(AUTH_KEY)
  } else {
    localStorage.setItem(AUTH_KEY, JSON.stringify(session))
  }
}

export function authenticateUser(email, password) {
  const db = loadDb()
  const normalized = email.trim().toLowerCase()
  const user = db.users.find((u) => u.email.toLowerCase() === normalized && u.password === password)
  if (!user) return { error: 'Invalid email or password.' }

  if (user.role === 'admin') {
    const workspace = db.workspaces.find((w) => w.id === user.workspaceId)
    if (!workspace) return { error: 'No workspace assigned to this account.' }
    if (workspace.status === 'suspended') {
      return { error: 'This workspace has been suspended. Contact your Super Admin.' }
    }
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      workspaceId: user.workspaceId,
    },
  }
}

export function listWorkspacesWithMeta() {
  const db = loadDb()
  return db.workspaces.map((ws) => {
    const admin = db.users.find((u) => u.workspaceId === ws.id && u.role === 'admin')
    const invoices = db.invoices[ws.id] || []
    return {
      ...ws,
      adminName: admin?.name || '—',
      adminEmail: admin?.email || '—',
      invoiceCount: invoices.length,
    }
  })
}

export function createWorkspaceWithAdmin({ workspaceName, adminName, adminEmail, adminPassword }) {
  const db = loadDb()
  const normalizedEmail = adminEmail.trim().toLowerCase()
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return { error: 'An account with this email already exists.' }
  }

  const workspaceId = `ws-${Date.now()}`
  const userId = `usr-${Date.now()}`
  const now = new Date().toISOString()

  const newWorkspace = {
    id: workspaceId,
    name: workspaceName.trim(),
    status: 'active',
    createdAt: now,
    logo: null,
    business: {
      name: workspaceName.trim(),
      contact: adminName.trim(),
      address: '',
      email: normalizedEmail,
      phone: '',
      tax: '18%',
    },
  }

  const newUser = {
    id: userId,
    email: normalizedEmail,
    password: adminPassword,
    name: adminName.trim(),
    role: 'admin',
    workspaceId,
    createdAt: now,
  }

  db.workspaces.unshift(newWorkspace)
  db.users.push(newUser)
  db.invoices[workspaceId] = [createBlankInvoice('001')]
  saveDb(db)

  return { workspace: newWorkspace, user: newUser }
}

export function toggleWorkspaceStatus(workspaceId) {
  const db = loadDb()
  db.workspaces = db.workspaces.map((ws) =>
    ws.id === workspaceId ? { ...ws, status: ws.status === 'active' ? 'suspended' : 'active' } : ws
  )
  saveDb(db)
  return listWorkspacesWithMeta()
}

export function getWorkspace(workspaceId) {
  const db = loadDb()
  return db.workspaces.find((ws) => ws.id === workspaceId) || null
}

export function updateWorkspaceProfile(workspaceId, { business, logo }) {
  const db = loadDb()
  db.workspaces = db.workspaces.map((ws) =>
    ws.id === workspaceId
      ? {
          ...ws,
          name: business?.name?.trim() || ws.name,
          business: business ?? ws.business,
          logo: logo !== undefined ? logo : ws.logo,
        }
      : ws
  )
  saveDb(db)
  return getWorkspace(workspaceId)
}

export function listInvoices(workspaceId) {
  const db = loadDb()
  return db.invoices[workspaceId] || []
}

export function getInvoice(workspaceId, invoiceId) {
  const list = listInvoices(workspaceId)
  return list.find((inv) => inv.id === invoiceId) || null
}

export function saveInvoice(workspaceId, invoiceData) {
  const db = loadDb()
  const list = db.invoices[workspaceId] || []
  const exists = list.some((inv) => inv.id === invoiceData.id)
  const updated = { ...invoiceData, updatedAt: new Date().toISOString() }
  db.invoices[workspaceId] = exists
    ? list.map((inv) => (inv.id === invoiceData.id ? updated : inv))
    : [updated, ...list]
  saveDb(db)
  return updated
}

export function createNewInvoice(workspaceId) {
  const db = loadDb()
  const list = db.invoices[workspaceId] || []
  const nextNumber = String(list.length + 1).padStart(3, '0')
  const invoice = createBlankInvoice(nextNumber)
  db.invoices[workspaceId] = [invoice, ...list]
  saveDb(db)
  return invoice
}

export function duplicateInvoice(workspaceId, invoiceId) {
  const db = loadDb()
  const list = db.invoices[workspaceId] || []
  const source = list.find((inv) => inv.id === invoiceId)
  if (!source) return null
  const copy = {
    ...JSON.parse(JSON.stringify(source)),
    id: `inv-${Date.now()}`,
    status: 'draft',
    meta: { ...source.meta, number: `${source.meta.number}-COPY` },
    updatedAt: new Date().toISOString(),
  }
  db.invoices[workspaceId] = [copy, ...list]
  saveDb(db)
  return copy
}

export function deleteInvoice(workspaceId, invoiceId) {
  const db = loadDb()
  const list = db.invoices[workspaceId] || []
  db.invoices[workspaceId] = list.filter((inv) => inv.id !== invoiceId)
  saveDb(db)
  return db.invoices[workspaceId]
}
