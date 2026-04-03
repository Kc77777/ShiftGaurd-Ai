-- Manager / Supervisor operations foundation
-- Multi-tenant by organization_id, with explicit approval logs for AI-assisted actions.

-- 1) Extend role model (for setups that use text-based role column)
-- If your project uses enum roles, migrate enum separately before applying this script.
-- This update is no-op when role values are unrestricted text.

-- 2) Operations tables
create table if not exists public.manager_actions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  manager_user_id uuid not null,
  action_type text not null,
  action_payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  approval_required boolean not null default true,
  approved_by_user_id uuid,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.shift_reassignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  shift_id uuid not null,
  from_worker_id uuid,
  to_worker_id uuid,
  reason text,
  initiated_by_user_id uuid not null,
  status text not null default 'in_progress',
  created_at timestamptz not null default now()
);

create table if not exists public.message_threads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  thread_type text not null default 'staffing',
  subject text not null,
  created_by_user_id uuid not null,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  thread_id uuid not null references public.message_threads(id) on delete cascade,
  sender_user_id uuid not null,
  channel text not null default 'in_app',
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  sent_at timestamptz not null default now()
);

create table if not exists public.staffing_alerts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  shift_id uuid,
  client_id uuid,
  worker_id uuid,
  alert_type text not null,
  severity text not null default 'medium',
  state text not null default 'open',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.ai_suggestions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  actor_user_id uuid not null,
  scope text not null,
  prompt text not null,
  suggestion jsonb not null default '{}'::jsonb,
  requires_approval boolean not null default true,
  approval_state text not null default 'draft',
  created_at timestamptz not null default now()
);

create table if not exists public.worker_status_snapshots (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  worker_id uuid not null,
  status text not null,
  reliability_score numeric(5,2),
  overload_risk text,
  missed_clockins_7d int not null default 0,
  incident_count_30d int not null default 0,
  snapshot_at timestamptz not null default now()
);

-- 3) Helpful indexes
create index if not exists idx_manager_actions_org_created on public.manager_actions(organization_id, created_at desc);
create index if not exists idx_shift_reassignments_org_shift on public.shift_reassignments(organization_id, shift_id);
create index if not exists idx_staffing_alerts_org_state on public.staffing_alerts(organization_id, state, severity);
create index if not exists idx_ai_suggestions_org_created on public.ai_suggestions(organization_id, created_at desc);
create index if not exists idx_worker_snapshots_org_worker_time on public.worker_status_snapshots(organization_id, worker_id, snapshot_at desc);

-- 4) Enable RLS
alter table public.manager_actions enable row level security;
alter table public.shift_reassignments enable row level security;
alter table public.message_threads enable row level security;
alter table public.messages enable row level security;
alter table public.staffing_alerts enable row level security;
alter table public.ai_suggestions enable row level security;
alter table public.worker_status_snapshots enable row level security;

-- 5) Generic org isolation policies
-- Requires auth.jwt() to include organization_id and role claims.

drop policy if exists manager_actions_org_isolation on public.manager_actions;
create policy manager_actions_org_isolation on public.manager_actions
  using (organization_id::text = auth.jwt()->>'organization_id')
  with check (organization_id::text = auth.jwt()->>'organization_id');

drop policy if exists shift_reassignments_org_isolation on public.shift_reassignments;
create policy shift_reassignments_org_isolation on public.shift_reassignments
  using (organization_id::text = auth.jwt()->>'organization_id')
  with check (organization_id::text = auth.jwt()->>'organization_id');

drop policy if exists message_threads_org_isolation on public.message_threads;
create policy message_threads_org_isolation on public.message_threads
  using (organization_id::text = auth.jwt()->>'organization_id')
  with check (organization_id::text = auth.jwt()->>'organization_id');

drop policy if exists messages_org_isolation on public.messages;
create policy messages_org_isolation on public.messages
  using (organization_id::text = auth.jwt()->>'organization_id')
  with check (organization_id::text = auth.jwt()->>'organization_id');

drop policy if exists staffing_alerts_org_isolation on public.staffing_alerts;
create policy staffing_alerts_org_isolation on public.staffing_alerts
  using (organization_id::text = auth.jwt()->>'organization_id')
  with check (organization_id::text = auth.jwt()->>'organization_id');

drop policy if exists ai_suggestions_org_isolation on public.ai_suggestions;
create policy ai_suggestions_org_isolation on public.ai_suggestions
  using (organization_id::text = auth.jwt()->>'organization_id')
  with check (organization_id::text = auth.jwt()->>'organization_id');

drop policy if exists worker_status_snapshots_org_isolation on public.worker_status_snapshots;
create policy worker_status_snapshots_org_isolation on public.worker_status_snapshots
  using (organization_id::text = auth.jwt()->>'organization_id')
  with check (organization_id::text = auth.jwt()->>'organization_id');

-- 6) Role-restricted writes for manager-like roles
-- Managers/coordinators/admin can mutate operations records.
-- Workers can read only where business logic allows via service layer.

drop policy if exists manager_actions_write_roles on public.manager_actions;
create policy manager_actions_write_roles on public.manager_actions
  for all
  using ((auth.jwt()->>'role') in ('manager', 'coordinator', 'admin'))
  with check ((auth.jwt()->>'role') in ('manager', 'coordinator', 'admin'));

drop policy if exists shift_reassignments_write_roles on public.shift_reassignments;
create policy shift_reassignments_write_roles on public.shift_reassignments
  for all
  using ((auth.jwt()->>'role') in ('manager', 'coordinator', 'admin'))
  with check ((auth.jwt()->>'role') in ('manager', 'coordinator', 'admin'));

drop policy if exists staffing_alerts_write_roles on public.staffing_alerts;
create policy staffing_alerts_write_roles on public.staffing_alerts
  for all
  using ((auth.jwt()->>'role') in ('manager', 'coordinator', 'admin'))
  with check ((auth.jwt()->>'role') in ('manager', 'coordinator', 'admin'));

drop policy if exists ai_suggestions_write_roles on public.ai_suggestions;
create policy ai_suggestions_write_roles on public.ai_suggestions
  for all
  using ((auth.jwt()->>'role') in ('manager', 'coordinator', 'admin'))
  with check ((auth.jwt()->>'role') in ('manager', 'coordinator', 'admin'));
