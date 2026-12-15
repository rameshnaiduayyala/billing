import { createEphemeralClient, supabase } from './lib/supabase'
import { billingPlans } from './billing/plans'

export const PLAN_LIMITS = {
  free: {
    id: 'free',
    name: 'Free',
    price: '₹0/mo',
    maxInvoices: 10,
    maxClients: 10,
    maxMembers: 2,
    features: ['Up to 10 invoices / month', 'Up to 10 saved clients', 'Up to 2 team members', 'Public invoice links'],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    price: '₹299/mo',
    maxInvoices: Infinity,
    maxClients: Infinity,
    maxMembers: 5,
    features: ['Unlimited invoices', 'Unlimited clients', 'Up to 5 team members', 'Email sending & custom stamp'],
  },
  business: {
    id: 'business',
    name: 'Business',
    price: '₹799/mo',
    maxInvoices: Infinity,
    maxClients: Infinity,
    maxMembers: Infinity,
    features: ['Unlimited invoices', 'Unlimited clients', 'Unlimited team members', 'Priority support & audit logs'],
  },
}

export const defaultColumns = [
  { id: 'item', label: 'Item / service', type: 'text', width: 'wide' },
  { id: 'qty', label: 'Quantity', type: 'number', width: 'small' },
  { id: 'rate', label: 'Rate', type: 'number', width: 'medium' },
]

export function createDefaultSection(title = 'Line items', columns = defaultColumns) {
  return {
    id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    columns: columns.map((c) => ({ ...c })),
    items: [{ id: Date.now() + Math.random(), item: 'Service or product', qty: 1, rate: 0 }],
  }
}

const todayIso = () => new Date().toISOString().slice(0, 10)
const formatDisplayDate = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(d)
}

function makePublicId() {
  return `pub-${Math.random().toString(36).slice(2, 10)}`
}

function mapDbInvoice(row) {
  const rawItems = (row.invoice_items || [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((it) => ({ id: it.id, ...(it.values || {}) }))

  let sections
  if (row.columns && !Array.isArray(row.columns) && Array.isArray(row.columns.__sections)) {
    sections = row.columns.__sections.map((sec) => {
      const secItems = rawItems
        .filter((it) => it._sectionId === sec.id)
        .map(({ _sectionId, ...rest }) => rest)
      return {
        id: sec.id,
        title: sec.title || 'Line items',
        columns: Array.isArray(sec.columns) && sec.columns.length ? sec.columns : defaultColumns.map((c) => ({ ...c })),
        items: secItems.length ? secItems : [{ id: `tmp-${Date.now()}-${sec.id}`, item: '', qty: 1, rate: 0 }],
      }
    })
  } else {
    const cols = Array.isArray(row.columns) && row.columns.length ? row.columns : defaultColumns.map((c) => ({ ...c }))
    const cleanItems = rawItems.map(({ _sectionId, ...rest }) => rest)
    sections = [
      {
        id: 'sec-default',
        title: 'Line items',
        columns: cols,
        items: cleanItems.length ? cleanItems : [{ id: `tmp-${Date.now()}`, item: 'Service or product', qty: 1, rate: 0 }],
      },
    ]
  }

  const adjustments = row.invoice_adjustments || []
  const charges = adjustments
    .filter((a) => a.kind === 'charge')
    .map((a) => ({ id: a.id, label: a.label || '', amount: Number(a.amount || 0) }))
  const advances = adjustments
    .filter((a) => a.kind === 'advance')
    .map((a) => ({
      id: a.id,
      date: a.adjustment_date || '',
      details: a.details || '',
      amount: Number(a.amount || 0),
    }))

  const clientSnap = row.client_snapshot || (row.clients ? { name: row.clients.name, email: row.clients.email, address: row.clients.address } : null)

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    publicId: row.public_id || row.id,
    status: row.status || 'draft',
    clientId: row.client_id || null,
    client: clientSnap || { name: '', email: '', address: '' },
    meta: {
      number: row.invoice_number || 'INV-001',
      date: formatDisplayDate(row.issue_date) || formatDisplayDate(todayIso()),
      issueDateRaw: row.issue_date || todayIso(),
      due: row.payment_terms || 'Due on receipt',
      currency: row.currency || 'INR',
    },
    sections,
    columns: sections[0].columns,
    items: sections[0].items,
    discount: Number(row.discount || 0),
    calculationMode: row.calculation_mode || 'automatic',
    charges,
    taxEnabled: Boolean(row.tax_enabled),
    taxRate: Number(row.tax_rate || 0),
    advances,
    notes: row.notes || '',
    options: row.options || {
      showBank: false,
      showSignature: false,
      showStamp: false,
      bankName: '',
      accountNumber: '',
      ifsc: '',
      branch: '',
      terms: '',
    },
    template: row.template || 'forest',
    updatedAt: row.updated_at || row.created_at,
  }
}

/* Auth & User Context */
export async function getCurrentUserContext() {
  if (!supabase) return null
  const { data: authData, error: authErr } = await supabase.auth.getUser()
  if (authErr || !authData?.user) return null
  const authUser = authData.user

  const { data: adminRow } = await supabase
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', authUser.id)
    .maybeSingle()

  const isSuperAdmin = Boolean(adminRow)

  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('workspace_id, role')
    .eq('user_id', authUser.id)
    .order('created_at', { ascending: true })

  let primaryWorkspaceId = memberships?.[0]?.workspace_id || null

  if (!isSuperAdmin && !primaryWorkspaceId) {
    const res = await provisionWorkspace(authUser.id, authUser.email?.split('@')[0] || 'My Workspace', authUser.email)
    primaryWorkspaceId = res?.workspace?.id || null
  }

  return {
    id: authUser.id,
    email: authUser.email,
    name: authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User',
    role: isSuperAdmin ? 'super_admin' : memberships?.[0]?.role || 'owner',
    workspaceId: primaryWorkspaceId,
  }
}

export async function signInWithSupabase(email, password) {
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  })
  if (error) return { error: error.message }
  const user = await getCurrentUserContext()
  return { user }
}

export async function signUpWithSupabase(email, password, workspaceName) {
  if (!supabase) return { error: 'Supabase is not configured.' }
  const cleanEmail = email.trim().toLowerCase()
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: { data: { name: workspaceName || cleanEmail.split('@')[0] } },
  })
  if (error) return { error: error.message }
  if (!data.session) {
    return { confirmationRequired: true, message: 'Check your email to confirm your account, then sign in.' }
  }
  const user = await getCurrentUserContext()
  return { user }
}

export async function signOutSupabase() {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function provisionWorkspace(ownerId, name, email = '', role = 'owner') {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { data: ws, error } = await supabase
    .from('workspaces')
    .insert({ owner_id: ownerId, name: name.trim() || 'My Workspace' })
    .select()
    .single()

  if (error || !ws) return { error: error?.message || 'Failed to insert workspace.' }

  const { error: memErr } = await supabase.from('workspace_members').insert({
    workspace_id: ws.id,
    user_id: ownerId,
    role,
  })
  if (memErr) return { error: memErr.message }

  await supabase.from('business_settings').insert({
    workspace_id: ws.id,
    name: ws.name,
    email: email || '',
    tax_rate: 18,
  })

  await supabase.from('workspace_subscriptions').insert({
    workspace_id: ws.id,
    plan_id: 'free',
    status: 'active',
  })

  return { workspace: ws }
}

/* Super Admin: Workspaces */
export async function listWorkspacesWithMeta() {
  if (!supabase) return []
  const [{ data: workspaces, error }, plans] = await Promise.all([
    supabase
      .from('workspaces')
      .select('id, name, owner_id, created_at, business_settings(email, contact), workspace_subscriptions(plan_id, status), invoices(id)')
      .order('created_at', { ascending: false }),
    getBillingPlans(),
  ])

  if (error || !workspaces) return []

  return workspaces.map((ws) => {
    const bs = Array.isArray(ws.business_settings) ? ws.business_settings[0] : ws.business_settings
    const sub = Array.isArray(ws.workspace_subscriptions) ? ws.workspace_subscriptions[0] : ws.workspace_subscriptions
    const planId = (sub?.plan_id || 'free').toLowerCase()
    const matchedPlan = plans.find((p) => p.id === planId) || PLAN_LIMITS[planId] || PLAN_LIMITS.free
    const invoiceLimit = matchedPlan.maxInvoices === Infinity ? null : matchedPlan.maxInvoices
    return {
      id: ws.id,
      name: ws.name,
      ownerId: ws.owner_id,
      createdAt: ws.created_at,
      plan: planId,
      planName: matchedPlan.name,
      invoiceLimit,
      status: sub?.status || 'active',
      adminName: bs?.contact || 'Owner',
      adminEmail: bs?.email || '—',
      invoiceCount: Array.isArray(ws.invoices) ? ws.invoices.length : 0,
    }
  })
}

export async function createWorkspaceAsSuperAdmin({
  workspaceName,
  adminName,
  adminEmail,
  password = '',
  phone = '',
  address = '',
  taxRate = '18',
  planId = 'free',
  logo = null,
}) {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { data: authData } = await supabase.auth.getUser()
  const currentUserId = authData?.user?.id
  if (!currentUserId) return { error: 'Not authenticated.' }

  let ownerId = currentUserId
  let confirmationNotice = ''

  if (password) {
    if (!adminEmail?.trim()) return { error: 'Business email is required when setting a password.' }
    if (password.length < 6) return { error: 'Password must be at least 6 characters.' }
    const ephemeral = createEphemeralClient()
    const { data: signUpData, error: signUpErr } = await ephemeral.auth.signUp({
      email: adminEmail.trim().toLowerCase(),
      password,
      options: { data: { name: adminName?.trim() || '' } },
    })
    if (signUpErr) {
      if (signUpErr.code === 'over_email_send_rate_limit' || signUpErr.message?.toLowerCase().includes('rate limit')) {
        return {
          error:
            'Supabase email rate limit exceeded. Turn OFF "Confirm email" in Supabase Dashboard (Authentication → Providers → Email) or leave Login password blank to create the workspace without sending an email.',
        }
      }
      return { error: signUpErr.message }
    }
    if (signUpData?.user && Array.isArray(signUpData.user.identities) && signUpData.user.identities.length === 0) {
      return { error: 'This email is already registered in Supabase Auth.' }
    }
    if (signUpData?.user?.id) {
      ownerId = signUpData.user.id
    }
    if (signUpData?.user && !signUpData?.session) {
      confirmationNotice = `Account created for ${adminEmail.trim().toLowerCase()}, but Supabase "Confirm email" is enabled. The user must confirm their email (or disable Confirm email in Supabase Auth -> Providers -> Email) before signing in.`
    }
  }

  const provRes = await provisionWorkspace(ownerId, workspaceName, adminEmail, password ? 'admin' : 'owner')
  if (provRes?.error || !provRes?.workspace) {
    return { error: provRes?.error || 'Could not create workspace. Check RLS policies.' }
  }
  const ws = provRes.workspace

  const parsedTax = Number.parseFloat(String(taxRate || '0').replace('%', '')) || 0

  await supabase
    .from('business_settings')
    .update({
      name: workspaceName.trim(),
      contact: adminName?.trim() || '',
      email: adminEmail?.trim() || '',
      phone: phone?.trim() || '',
      address: address?.trim() || '',
      tax_rate: parsedTax,
      logo_path: logo || null,
      updated_at: new Date().toISOString(),
    })
    .eq('workspace_id', ws.id)

  if (planId && planId !== 'free') {
    await supabase
      .from('workspace_subscriptions')
      .upsert(
        { workspace_id: ws.id, plan_id: planId, status: 'active', updated_at: new Date().toISOString() },
        { onConflict: 'workspace_id' }
      )
  }

  return { workspace: ws, confirmationNotice }
}

export async function deleteWorkspaceAsSuperAdmin(workspaceId) {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.from('workspaces').delete().eq('id', workspaceId)
  if (error) return { error: error.message }
  return { workspaces: await listWorkspacesWithMeta() }
}

/* Workspace Details & Business Settings */
export async function getWorkspace(workspaceId) {
  if (!supabase || !workspaceId) return null
  const { data: ws, error } = await supabase
    .from('workspaces')
    .select('id, name, owner_id, created_at, business_settings(*), workspace_subscriptions(*)')
    .eq('id', workspaceId)
    .maybeSingle()

  if (error || !ws) return null
  const bs = Array.isArray(ws.business_settings) ? ws.business_settings[0] : ws.business_settings
  const sub = Array.isArray(ws.workspace_subscriptions) ? ws.workspace_subscriptions[0] : ws.workspace_subscriptions

  return {
    id: ws.id,
    name: ws.name,
    ownerId: ws.owner_id,
    createdAt: ws.created_at,
    plan: sub?.plan_id || 'free',
    status: sub?.status || 'active',
    logo: bs?.logo_path || null,
    business: {
      name: bs?.name ?? ws.name,
      contact: bs?.contact ?? '',
      address: bs?.address ?? '',
      email: bs?.email ?? '',
      phone: bs?.phone ?? '',
      tax: bs?.tax_rate !== undefined && bs?.tax_rate !== null ? `${bs.tax_rate}%` : '0%',
    },
  }
}

export async function updateWorkspaceProfile(workspaceId, { business, logo }) {
  if (!supabase) return null
  const parsedTax = Number.parseFloat(String(business?.tax || '0').replace('%', '')) || 0

  const payload = {
    workspace_id: workspaceId,
    name: business?.name ?? '',
    contact: business?.contact ?? '',
    address: business?.address ?? '',
    email: business?.email ?? '',
    phone: business?.phone ?? '',
    tax_rate: parsedTax,
    updated_at: new Date().toISOString(),
  }
  if (logo !== undefined) {
    payload.logo_path = logo
  }

  await supabase.from('business_settings').upsert(payload, { onConflict: 'workspace_id' })

  if (business?.name?.trim()) {
    await supabase.from('workspaces').update({ name: business.name.trim() }).eq('id', workspaceId)
  }

  return getWorkspace(workspaceId)
}

export async function updateWorkspacePlan(workspaceId, planId) {
  if (!supabase) return null
  await supabase
    .from('workspace_subscriptions')
    .upsert({ workspace_id: workspaceId, plan_id: planId, status: 'active', updated_at: new Date().toISOString() }, { onConflict: 'workspace_id' })
  return getWorkspace(workspaceId)
}

export async function getBillingPlans() {
  if (!supabase) return Object.values(PLAN_LIMITS)
  const { data } = await supabase
    .from('billing_plans')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (!data || data.length === 0) {
    return billingPlans.map((p) => PLAN_LIMITS[p.id] || {
      id: p.id,
      name: p.name,
      price: `₹${p.priceInr}/${p.interval}`,
      maxInvoices: p.invoiceLimit ?? Infinity,
      maxClients: Infinity,
      maxMembers: Infinity,
      features: [],
    })
  }

  return data.map((row) => ({
    id: row.name.toLowerCase(),
    dbId: row.id,
    name: row.name,
    description: row.description || '',
    price: `₹${row.price_inr}/${row.billing_interval}`,
    maxInvoices: row.invoice_limit ?? Infinity,
    maxClients: Infinity,
    maxMembers: Infinity,
    features: Array.isArray(row.features) ? row.features : [],
  }))
}

export async function listAllBillingPlans() {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('billing_plans')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (error || !data) return []
  return data
}

export async function saveBillingPlan(planData) {
  if (!supabase) return { error: 'Supabase not configured.' }
  const payload = {
    name: planData.name.trim(),
    description: planData.description?.trim() || '',
    price_inr: Number(planData.price_inr || 0),
    billing_interval: planData.billing_interval || 'month',
    invoice_limit: planData.invoice_limit === '' || planData.invoice_limit === null ? null : Number(planData.invoice_limit),
    features: Array.isArray(planData.features) ? planData.features : [],
    is_active: Boolean(planData.is_active),
    sort_order: Number(planData.sort_order || 0),
  }

  if (planData.id) {
    const { error } = await supabase.from('billing_plans').update(payload).eq('id', planData.id)
    if (error) return { error: error.message }
  } else {
    const { error } = await supabase.from('billing_plans').insert(payload)
    if (error) return { error: error.message }
  }

  return { plans: await listAllBillingPlans() }
}

export async function deleteBillingPlan(planId) {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { error } = await supabase.from('billing_plans').delete().eq('id', planId)
  if (error) return { error: error.message }
  return { plans: await listAllBillingPlans() }
}

export async function getWorkspaceUsage(workspaceId) {
  const [ws, plans, invoices, clients, members] = await Promise.all([
    getWorkspace(workspaceId),
    getBillingPlans(),
    listInvoices(workspaceId),
    listClients(workspaceId),
    listMembers(workspaceId),
  ])
  const planId = (ws?.plan || 'free').toLowerCase()
  const plan = plans.find((p) => p.id === planId) || PLAN_LIMITS[planId] || PLAN_LIMITS.free
  return {
    plan,
    invoicesCount: invoices.length,
    clientsCount: clients.length,
    membersCount: members.length,
    canCreateInvoice: invoices.length < plan.maxInvoices,
    canAddClient: clients.length < plan.maxClients,
    canAddMember: members.length < plan.maxMembers,
  }
}

/* Invoices */
export async function listInvoices(workspaceId) {
  if (!supabase || !workspaceId) return []
  const { data, error } = await supabase
    .from('invoices')
    .select('*, clients(*), invoice_items(*), invoice_adjustments(*)')
    .eq('workspace_id', workspaceId)
    .order('updated_at', { ascending: false })

  if (error || !data) return []
  return data.map(mapDbInvoice)
}

export async function getInvoice(workspaceId, invoiceId) {
  if (!supabase || !invoiceId) return null
  const { data, error } = await supabase
    .from('invoices')
    .select('*, clients(*), invoice_items(*), invoice_adjustments(*)')
    .eq('workspace_id', workspaceId)
    .eq('id', invoiceId)
    .maybeSingle()

  if (error || !data) return null
  return mapDbInvoice(data)
}

export async function getPublicInvoice(publicId) {
  if (!supabase || !publicId) return null
  const { data: invRow, error } = await supabase
    .from('invoices')
    .select('*, clients(*), invoice_items(*), invoice_adjustments(*)')
    .eq('public_id', publicId)
    .maybeSingle()

  if (error || !invRow) return null

  const [{ data: wsRow }, { data: bsRow }] = await Promise.all([
    supabase.from('workspaces').select('id, name').eq('id', invRow.workspace_id).maybeSingle(),
    supabase.from('business_settings').select('*').eq('workspace_id', invRow.workspace_id).maybeSingle(),
  ])

  const workspace = {
    id: invRow.workspace_id,
    name: bsRow?.name || wsRow?.name || 'Invoice',
    logo: bsRow?.logo_path || null,
    business: {
      name: bsRow?.name || wsRow?.name || '',
      contact: bsRow?.contact || '',
      address: bsRow?.address || '',
      email: bsRow?.email || '',
      phone: bsRow?.phone || '',
      tax: bsRow?.tax_rate !== undefined && bsRow?.tax_rate !== null ? `${bsRow.tax_rate}%` : '0%',
    },
  }

  return { workspace, invoice: mapDbInvoice(invRow) }
}

function serializeSections(invoiceData) {
  const sections = Array.isArray(invoiceData.sections) && invoiceData.sections.length
    ? invoiceData.sections
    : [{ id: 'sec-default', title: 'Line items', columns: invoiceData.columns || defaultColumns, items: invoiceData.items || [] }]

  const columnsPayload = {
    __sections: sections.map((sec) => ({
      id: sec.id,
      title: sec.title || 'Line items',
      columns: sec.columns || defaultColumns,
    })),
  }

  const itemRows = []
  let sortIdx = 0
  for (const sec of sections) {
    for (const row of sec.items || []) {
      const { id: _id, ...values } = row
      itemRows.push({ sort_order: sortIdx++, values: { ...values, _sectionId: sec.id } })
    }
  }
  return { columnsPayload, itemRows }
}

export async function insertInvoice(workspaceId, invoiceData) {
  if (!supabase) return { error: 'Supabase not configured.' }
  const usage = await getWorkspaceUsage(workspaceId)
  if (!usage.canCreateInvoice) {
    return { error: `Invoice limit reached (${usage.plan.maxInvoices}) on ${usage.plan.name}. Upgrade your plan.` }
  }

  const publicId = invoiceData.publicId || makePublicId()
  const { columnsPayload, itemRows } = serializeSections(invoiceData)

  const { data: created, error } = await supabase
    .from('invoices')
    .insert({
      workspace_id: workspaceId,
      public_id: publicId,
      invoice_number: invoiceData.meta?.number || 'INV-001',
      issue_date: invoiceData.meta?.issueDateRaw || todayIso(),
      payment_terms: invoiceData.meta?.due || 'Due on receipt',
      currency: invoiceData.meta?.currency || 'INR',
      status: invoiceData.status || 'draft',
      tax_enabled: Boolean(invoiceData.taxEnabled),
      discount: Number(invoiceData.discount || 0),
      notes: invoiceData.notes || '',
      template: invoiceData.template || 'forest',
      calculation_mode: invoiceData.calculationMode || 'automatic',
      columns: columnsPayload,
      options: invoiceData.options || {},
      client_snapshot: invoiceData.client || { name: '', email: '', address: '' },
    })
    .select()
    .single()

  if (error || !created) return { error: error?.message || 'Could not save invoice.' }

  if (itemRows.length) {
    await supabase.from('invoice_items').insert(
      itemRows.map((r) => ({ invoice_id: created.id, sort_order: r.sort_order, values: r.values }))
    )
  }

  const adjRows = [
    ...(invoiceData.charges || []).map((c) => ({
      invoice_id: created.id,
      kind: 'charge',
      label: c.label || '',
      amount: Number(c.amount || 0),
    })),
    ...(invoiceData.advances || []).map((a) => ({
      invoice_id: created.id,
      kind: 'advance',
      details: a.details || '',
      adjustment_date: a.date || null,
      amount: Number(a.amount || 0),
    })),
  ]
  if (adjRows.length) {
    await supabase.from('invoice_adjustments').insert(adjRows)
  }

  const full = await getInvoice(workspaceId, created.id)
  return { invoice: full }
}

export async function createNewInvoice(workspaceId) {
  if (!supabase) return { error: 'Supabase not configured.' }
  const usage = await getWorkspaceUsage(workspaceId)
  if (!usage.canCreateInvoice) {
    return { error: `Invoice limit reached (${usage.plan.maxInvoices}) on ${usage.plan.name}. Upgrade your plan.` }
  }

  const nextNum = String(usage.invoicesCount + 1).padStart(3, '0')
  const invoiceNumber = `INV-${new Date().getFullYear()}-${nextNum}`
  const publicId = makePublicId()

  const { data: created, error } = await supabase
    .from('invoices')
    .insert({
      workspace_id: workspaceId,
      public_id: publicId,
      invoice_number: invoiceNumber,
      issue_date: todayIso(),
      payment_terms: 'Due on receipt',
      currency: 'INR',
      status: 'draft',
      columns: defaultColumns,
      calculation_mode: 'automatic',
      options: { showBank: false, showSignature: false, showStamp: false, bankName: '', accountNumber: '', ifsc: '', branch: '', terms: '' },
      client_snapshot: { name: '', email: '', address: '' },
    })
    .select()
    .single()

  if (error || !created) return { error: error?.message || 'Could not create invoice.' }

  await supabase.from('invoice_items').insert({
    invoice_id: created.id,
    sort_order: 0,
    values: { item: 'Service or product', qty: 1, rate: 0 },
  })

  const full = await getInvoice(workspaceId, created.id)
  return { invoice: full }
}

export async function saveInvoice(workspaceId, invoiceData) {
  if (!supabase || !invoiceData?.id) return null
  const { columnsPayload, itemRows } = serializeSections(invoiceData)

  const { error } = await supabase
    .from('invoices')
    .update({
      invoice_number: invoiceData.meta?.number || 'INV-001',
      payment_terms: invoiceData.meta?.due || 'Due on receipt',
      currency: invoiceData.meta?.currency || 'INR',
      status: invoiceData.status || 'draft',
      tax_enabled: Boolean(invoiceData.taxEnabled),
      discount: Number(invoiceData.discount || 0),
      notes: invoiceData.notes || '',
      template: invoiceData.template || 'forest',
      calculation_mode: invoiceData.calculationMode || 'automatic',
      columns: columnsPayload,
      options: invoiceData.options || {},
      client_snapshot: invoiceData.client || { name: '', email: '', address: '' },
      updated_at: new Date().toISOString(),
    })
    .eq('id', invoiceData.id)
    .eq('workspace_id', workspaceId)

  if (error) return null

  // Sync line items
  await supabase.from('invoice_items').delete().eq('invoice_id', invoiceData.id)
  if (itemRows.length) {
    await supabase.from('invoice_items').insert(
      itemRows.map((r) => ({ invoice_id: invoiceData.id, sort_order: r.sort_order, values: r.values }))
    )
  }

  // Sync charges and advances
  await supabase.from('invoice_adjustments').delete().eq('invoice_id', invoiceData.id)
  const adjRows = [
    ...(invoiceData.charges || []).map((c) => ({
      invoice_id: invoiceData.id,
      kind: 'charge',
      label: c.label || '',
      amount: Number(c.amount || 0),
    })),
    ...(invoiceData.advances || []).map((a) => ({
      invoice_id: invoiceData.id,
      kind: 'advance',
      details: a.details || '',
      adjustment_date: a.date || null,
      amount: Number(a.amount || 0),
    })),
  ]
  if (adjRows.length) {
    await supabase.from('invoice_adjustments').insert(adjRows)
  }

  return invoiceData
}

export async function updateInvoiceStatus(workspaceId, invoiceId, status) {
  if (!supabase) return null
  await supabase
    .from('invoices')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', invoiceId)
    .eq('workspace_id', workspaceId)
  return listInvoices(workspaceId)
}

export async function duplicateInvoice(workspaceId, invoiceId) {
  const source = await getInvoice(workspaceId, invoiceId)
  if (!source) return { error: 'Invoice not found.' }
  const usage = await getWorkspaceUsage(workspaceId)
  if (!usage.canCreateInvoice) {
    return { error: `Invoice limit reached (${usage.plan.maxInvoices}) on ${usage.plan.name}.` }
  }

  const { columnsPayload, itemRows } = serializeSections(source)

  const { data: created, error } = await supabase
    .from('invoices')
    .insert({
      workspace_id: workspaceId,
      public_id: makePublicId(),
      invoice_number: `${source.meta.number}-COPY`,
      issue_date: todayIso(),
      payment_terms: source.meta.due,
      currency: source.meta.currency,
      status: 'draft',
      tax_enabled: source.taxEnabled,
      discount: source.discount,
      notes: source.notes,
      template: source.template,
      calculation_mode: source.calculationMode,
      columns: columnsPayload,
      options: source.options,
      client_snapshot: source.client,
    })
    .select()
    .single()

  if (error || !created) return { error: error?.message || 'Could not duplicate invoice.' }

  if (itemRows.length) {
    await supabase.from('invoice_items').insert(
      itemRows.map((r) => ({ invoice_id: created.id, sort_order: r.sort_order, values: r.values }))
    )
  }

  const adjRows = [
    ...(source.charges || []).map((c) => ({ invoice_id: created.id, kind: 'charge', label: c.label || '', amount: Number(c.amount || 0) })),
    ...(source.advances || []).map((a) => ({ invoice_id: created.id, kind: 'advance', details: a.details || '', adjustment_date: a.date || null, amount: Number(a.amount || 0) })),
  ]
  if (adjRows.length) await supabase.from('invoice_adjustments').insert(adjRows)

  return { invoice: await getInvoice(workspaceId, created.id) }
}

export async function deleteInvoice(workspaceId, invoiceId) {
  if (!supabase) return []
  await supabase.from('invoices').delete().eq('id', invoiceId).eq('workspace_id', workspaceId)
  return listInvoices(workspaceId)
}

export async function recordInvoiceEmailSent(workspaceId, invoiceId) {
  if (!supabase) return null
  await supabase
    .from('invoices')
    .update({ status: 'sent', updated_at: new Date().toISOString() })
    .eq('id', invoiceId)
    .eq('workspace_id', workspaceId)
  return getInvoice(workspaceId, invoiceId)
}

/* Clients */
export async function listClients(workspaceId) {
  if (!supabase || !workspaceId) return []
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  if (error || !data) return []
  return data
}

export async function saveClient(workspaceId, clientData) {
  if (!supabase) return { error: 'Supabase not configured.' }
  if (clientData.id) {
    const { error } = await supabase
      .from('clients')
      .update({
        name: clientData.name.trim(),
        email: clientData.email?.trim() || '',
        address: clientData.address?.trim() || '',
      })
      .eq('id', clientData.id)
      .eq('workspace_id', workspaceId)
    if (error) return { error: error.message }
  } else {
    const usage = await getWorkspaceUsage(workspaceId)
    if (!usage.canAddClient) {
      return { error: `Client limit reached (${usage.plan.maxClients}) on ${usage.plan.name}.` }
    }
    const { error } = await supabase.from('clients').insert({
      workspace_id: workspaceId,
      name: clientData.name.trim(),
      email: clientData.email?.trim() || '',
      address: clientData.address?.trim() || '',
    })
    if (error) return { error: error.message }
  }
  return { clients: await listClients(workspaceId) }
}

export async function deleteClient(workspaceId, clientId) {
  if (!supabase) return []
  await supabase.from('clients').delete().eq('id', clientId).eq('workspace_id', workspaceId)
  return listClients(workspaceId)
}

/* Team Members */
export async function listMembers(workspaceId) {
  if (!supabase || !workspaceId) return []
  const { data, error } = await supabase
    .from('workspace_members')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true })

  if (error || !data) return []
  return data.map((m) => ({
    id: m.user_id,
    workspaceId: m.workspace_id,
    role: m.role,
    createdAt: m.created_at,
  }))
}

export async function updateMemberRole(workspaceId, userId, role) {
  if (!supabase) return []
  await supabase
    .from('workspace_members')
    .update({ role })
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
  return listMembers(workspaceId)
}

export async function removeMember(workspaceId, userId) {
  if (!supabase) return []
  await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
  return listMembers(workspaceId)
}
