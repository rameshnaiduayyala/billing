create extension if not exists "pgcrypto";

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'My workspace',
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.business_settings (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  name text not null default '', contact text default '', address text default '', email text default '', phone text default '', tax_rate numeric(5,2) not null default 0, logo_path text, updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade, name text not null, email text default '', address text default '', created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade, client_id uuid references public.clients(id) on delete set null, public_id text unique default encode(gen_random_bytes(6), 'hex'), invoice_number text not null, issue_date date, payment_terms text default 'Due on receipt', currency text not null default 'INR', status text not null default 'draft' check (status in ('draft', 'saved', 'sent', 'paid', 'cancelled')), tax_enabled boolean not null default false, tax_rate numeric(5,2) not null default 0, discount numeric(12,2) not null default 0, notes text default '', template text not null default 'forest', calculation_mode text not null default 'automatic', columns jsonb not null default '[]'::jsonb, options jsonb not null default '{}'::jsonb, client_snapshot jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

alter table public.invoices drop constraint if exists invoices_status_check;
alter table public.invoices add constraint invoices_status_check check (status in ('draft', 'saved', 'sent', 'paid', 'cancelled'));

alter table public.invoices add column if not exists public_id text unique default encode(gen_random_bytes(6), 'hex');
alter table public.invoices add column if not exists calculation_mode text not null default 'automatic';
alter table public.invoices add column if not exists columns jsonb not null default '[]'::jsonb;
alter table public.invoices add column if not exists options jsonb not null default '{}'::jsonb;
alter table public.invoices add column if not exists client_snapshot jsonb not null default '{}'::jsonb;

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(), invoice_id uuid not null references public.invoices(id) on delete cascade, sort_order integer not null default 0, values jsonb not null default '{}'::jsonb
);

create table if not exists public.invoice_adjustments (
  id uuid primary key default gen_random_uuid(), invoice_id uuid not null references public.invoices(id) on delete cascade, kind text not null check (kind in ('charge', 'advance')), label text default '', details text default '', adjustment_date date, amount numeric(12,2) not null default 0
);

create table if not exists public.workspace_subscriptions (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  plan_id text not null default 'free',
  razorpay_subscription_id text unique,
  status text not null default 'active' check (status in ('active', 'pending', 'halted', 'cancelled', 'expired')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workspace_subscriptions drop constraint if exists workspace_subscriptions_plan_id_check;

create table if not exists public.workspace_usage (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  usage_month date not null,
  invoices_created integer not null default 0,
  primary key (workspace_id, usage_month)
);

create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.billing_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  price_inr numeric(12,2) not null default 0,
  billing_interval text not null default 'month' check (billing_interval in ('month', 'year', 'one_time')),
  invoice_limit integer,
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.razorpay_payments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  plan_id uuid references public.billing_plans(id) on delete set null,
  razorpay_order_id text unique not null,
  razorpay_payment_id text unique,
  amount_inr numeric(12,2) not null,
  status text not null default 'created' check (status in ('created', 'authorized', 'captured', 'failed', 'refunded')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

alter table public.workspace_subscriptions enable row level security;
alter table public.workspace_usage enable row level security;
alter table public.platform_admins enable row level security;
alter table public.billing_plans enable row level security;
alter table public.razorpay_payments enable row level security;
drop policy if exists "members can read subscriptions" on public.workspace_subscriptions;
create policy "members can read subscriptions" on public.workspace_subscriptions for select using (public.is_workspace_member(workspace_id));
drop policy if exists "members can read usage" on public.workspace_usage;
create policy "members can read usage" on public.workspace_usage for select using (public.is_workspace_member(workspace_id));
drop policy if exists "platform admins can read own role" on public.platform_admins;
create policy "platform admins can read own role" on public.platform_admins for select using (user_id = auth.uid());
drop policy if exists "everyone can read active billing plans" on public.billing_plans;
create policy "everyone can read active billing plans" on public.billing_plans for select using (is_active = true);
drop policy if exists "platform admins can manage billing plans" on public.billing_plans;
create policy "platform admins can manage billing plans" on public.billing_plans for all using (public.is_platform_admin()) with check (public.is_platform_admin());
drop policy if exists "members can read own payments" on public.razorpay_payments;
create policy "members can read own payments" on public.razorpay_payments for select using (public.is_workspace_member(workspace_id));

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.business_settings enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.invoice_adjustments enable row level security;

create or replace function public.is_platform_admin() returns boolean language sql security definer set search_path = public as $$ select exists (select 1 from public.platform_admins where user_id = auth.uid()); $$;

create or replace function public.is_workspace_member(target_workspace uuid) returns boolean language sql security definer set search_path = public as $$ select public.is_platform_admin() or exists (select 1 from public.workspace_members where workspace_id = target_workspace and user_id = auth.uid()); $$;

drop policy if exists "workspace members can read workspaces" on public.workspaces;
create policy "workspace members can read workspaces" on public.workspaces for select using (owner_id = auth.uid() or public.is_workspace_member(id));
drop policy if exists "public can read shared invoice workspaces" on public.workspaces;
create policy "public can read shared invoice workspaces" on public.workspaces for select using (exists (select 1 from public.invoices i where i.workspace_id = id and i.public_id is not null));
drop policy if exists "owners and platform admins can manage workspaces" on public.workspaces;
create policy "owners and platform admins can manage workspaces" on public.workspaces for all using (owner_id = auth.uid() or public.is_platform_admin()) with check (owner_id = auth.uid() or public.is_platform_admin());
drop policy if exists "members can read memberships" on public.workspace_members;
create policy "members can read memberships" on public.workspace_members for select using (user_id = auth.uid() or public.is_workspace_member(workspace_id));
drop policy if exists "members can manage memberships" on public.workspace_members;
create policy "members can manage memberships" on public.workspace_members for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
drop policy if exists "members can manage business settings" on public.business_settings;
create policy "members can manage business settings" on public.business_settings for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
drop policy if exists "public can read shared invoice business settings" on public.business_settings;
create policy "public can read shared invoice business settings" on public.business_settings for select using (exists (select 1 from public.invoices i where i.workspace_id = workspace_id and i.public_id is not null));
drop policy if exists "members can manage clients" on public.clients;
create policy "members can manage clients" on public.clients for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
drop policy if exists "members can manage invoices" on public.invoices;
create policy "members can manage invoices" on public.invoices for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
drop policy if exists "public can read shared invoices" on public.invoices;
create policy "public can read shared invoices" on public.invoices for select using (public_id is not null);
drop policy if exists "members can manage invoice items" on public.invoice_items;
create policy "members can manage invoice items" on public.invoice_items for all using (exists (select 1 from public.invoices i where i.id = invoice_id and public.is_workspace_member(i.workspace_id))) with check (exists (select 1 from public.invoices i where i.id = invoice_id and public.is_workspace_member(i.workspace_id)));
drop policy if exists "public can read shared invoice items" on public.invoice_items;
create policy "public can read shared invoice items" on public.invoice_items for select using (exists (select 1 from public.invoices i where i.id = invoice_id and i.public_id is not null));
drop policy if exists "members can manage invoice adjustments" on public.invoice_adjustments;
create policy "members can manage invoice adjustments" on public.invoice_adjustments for all using (exists (select 1 from public.invoices i where i.id = invoice_id and public.is_workspace_member(i.workspace_id))) with check (exists (select 1 from public.invoices i where i.id = invoice_id and public.is_workspace_member(i.workspace_id)));
drop policy if exists "public can read shared invoice adjustments" on public.invoice_adjustments;
create policy "public can read shared invoice adjustments" on public.invoice_adjustments for select using (exists (select 1 from public.invoices i where i.id = invoice_id and i.public_id is not null));
drop policy if exists "members can manage subscriptions" on public.workspace_subscriptions;
create policy "members can manage subscriptions" on public.workspace_subscriptions for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
