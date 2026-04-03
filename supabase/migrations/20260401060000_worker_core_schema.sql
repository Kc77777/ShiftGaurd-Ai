-- Worker-facing core schema: organizations, profiles, clients, shifts, clock events,
-- compliance logs, incidents, alerts. Multi-tenant via organization_id + strict RLS.
-- Expects JWT custom claims: organization_id (uuid text), role (worker|coordinator|manager|admin).

do $legacy_table$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'organisations'
  )
  and not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'organizations'
  ) then
    alter table public.organisations rename to organizations;
  end if;
end;
$legacy_table$;

-- ---------------------------------------------------------------------------
-- Core tables
-- ---------------------------------------------------------------------------

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete restrict,
  full_name text,
  email text,
  role text not null check (role in ('worker', 'coordinator', 'manager', 'admin', 'org_admin')),
  team_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If `profiles` already existed (Supabase starter / older project), CREATE TABLE was skipped
-- and columns like organization_id were never added — fix with ALTER.
alter table public.profiles add column if not exists organization_id uuid;
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists role text;
alter table public.profiles add column if not exists team_name text;
alter table public.profiles add column if not exists created_at timestamptz;
alter table public.profiles add column if not exists updated_at timestamptz;

alter table public.profiles alter column created_at set default now();
alter table public.profiles alter column updated_at set default now();

do $f$
begin
  alter table public.profiles
    add constraint profiles_organization_id_fkey
    foreign key (organization_id) references public.organizations (id) on delete restrict;
exception
  when duplicate_object then null;
end;
$f$;

create index if not exists idx_profiles_org on public.profiles (organization_id);
create index if not exists idx_profiles_role on public.profiles (organization_id, role);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  full_name text not null,
  ndis_number text,
  address text,
  suburb text,
  latitude double precision,
  longitude double precision,
  gps_radius_metres int not null default 200 check (gps_radius_metres between 50 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_org on public.clients (organization_id);

create table if not exists public.shifts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete restrict,
  worker_id uuid references public.profiles (id) on delete set null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'active', 'completed', 'cancelled', 'unfilled')),
  shift_type text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shifts_time_valid check (end_at > start_at)
);

create index if not exists idx_shifts_org_start on public.shifts (organization_id, start_at);
create index if not exists idx_shifts_worker on public.shifts (organization_id, worker_id, start_at);

-- GPS-verified clock events (worker submits; coordinators read)
create table if not exists public.shift_clock_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  shift_id uuid not null references public.shifts (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null check (event_type in ('clock_in', 'clock_out')),
  occurred_at timestamptz not null default now(),
  latitude double precision,
  longitude double precision,
  distance_metres numeric(12, 2),
  within_radius boolean,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_clock_shift on public.shift_clock_events (shift_id, occurred_at desc);
create index if not exists idx_clock_worker on public.shift_clock_events (organization_id, worker_id);

-- Post-shift compliance / quick log
create table if not exists public.shift_compliance_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  shift_id uuid not null references public.shifts (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  activities text[] not null default '{}',
  notes text,
  ai_summary text,
  checklist jsonb not null default '{}'::jsonb,
  submitted_at timestamptz not null default now()
);

create unique index if not exists uq_compliance_one_per_shift_worker
  on public.shift_compliance_logs (shift_id, worker_id);

-- Incidents reported by workers
create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  shift_id uuid references public.shifts (id) on delete set null,
  client_id uuid references public.clients (id) on delete set null,
  reported_by_worker_id uuid not null references public.profiles (id) on delete restrict,
  incident_type text not null,
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  description text not null,
  status text not null default 'new' check (status in ('new', 'under_review', 'resolved', 'escalated')),
  coordinator_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_incidents_org on public.incidents (organization_id, created_at desc);
create index if not exists idx_incidents_worker on public.incidents (reported_by_worker_id);

-- In-app / operational alerts for workers
create table if not exists public.worker_alerts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_worker_alerts_unread on public.worker_alerts (worker_id, read_at);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.shifts enable row level security;
alter table public.shift_clock_events enable row level security;
alter table public.shift_compliance_logs enable row level security;
alter table public.incidents enable row level security;
alter table public.worker_alerts enable row level security;

-- Helper: same org as JWT
-- organization_id claim must match row.organization_id

-- Organisations: read own org only
drop policy if exists organizations_select_same_org on public.organizations;
create policy organizations_select_same_org on public.organizations
  for select using (id::text = auth.jwt()->>'organization_id');

-- Profiles: users in org can read profiles in same org; user can update own profile only
drop policy if exists profiles_select_same_org on public.profiles;
create policy profiles_select_same_org on public.profiles
  for select using (organization_id::text = auth.jwt()->>'organization_id');

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (id = auth.uid() and organization_id::text = auth.jwt()->>'organization_id')
  with check (id = auth.uid() and organization_id::text = auth.jwt()->>'organization_id');

-- Clients: staff roles see all clients in org; workers see clients they have shifts with
drop policy if exists clients_select_staff on public.clients;
create policy clients_select_staff on public.clients
  for select using (
    organization_id::text = auth.jwt()->>'organization_id'
    and (
      (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
      or exists (
        select 1 from public.shifts s
        where s.client_id = clients.id
          and s.worker_id = auth.uid()
          and s.organization_id = clients.organization_id
      )
    )
  );

-- Shifts: workers see assigned shifts; staff see all in org
drop policy if exists shifts_select on public.shifts;
create policy shifts_select on public.shifts
  for select using (
    organization_id::text = auth.jwt()->>'organization_id'
    and (
      (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
      or worker_id = auth.uid()
    )
  );

drop policy if exists shifts_write_staff on public.shifts;
create policy shifts_write_staff on public.shifts
  for all using (
    organization_id::text = auth.jwt()->>'organization_id'
    and (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
  )
  with check (
    organization_id::text = auth.jwt()->>'organization_id'
    and (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
  );

-- Clock events: worker inserts for own assigned shift; read own or staff read org
drop policy if exists clock_select on public.shift_clock_events;
create policy clock_select on public.shift_clock_events
  for select using (
    organization_id::text = auth.jwt()->>'organization_id'
    and (
      (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
      or worker_id = auth.uid()
    )
  );

drop policy if exists clock_insert_worker on public.shift_clock_events;
create policy clock_insert_worker on public.shift_clock_events
  for insert with check (
    organization_id::text = auth.jwt()->>'organization_id'
    and worker_id = auth.uid()
    and (auth.jwt()->>'role') = 'worker'
    and exists (
      select 1 from public.shifts s
      where s.id = shift_id
        and s.worker_id = auth.uid()
        and s.organization_id::text = auth.jwt()->>'organization_id'
    )
  );

-- Compliance logs: worker upsert own; staff read org
drop policy if exists compliance_select on public.shift_compliance_logs;
create policy compliance_select on public.shift_compliance_logs
  for select using (
    organization_id::text = auth.jwt()->>'organization_id'
    and (
      (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
      or worker_id = auth.uid()
    )
  );

drop policy if exists compliance_insert_worker on public.shift_compliance_logs;
create policy compliance_insert_worker on public.shift_compliance_logs
  for insert with check (
    organization_id::text = auth.jwt()->>'organization_id'
    and worker_id = auth.uid()
    and (auth.jwt()->>'role') = 'worker'
    and exists (
      select 1 from public.shifts s
      where s.id = shift_id
        and s.worker_id = auth.uid()
    )
  );

drop policy if exists compliance_update_worker on public.shift_compliance_logs;
create policy compliance_update_worker on public.shift_compliance_logs
  for update using (
    organization_id::text = auth.jwt()->>'organization_id'
    and worker_id = auth.uid()
  )
  with check (
    organization_id::text = auth.jwt()->>'organization_id'
    and worker_id = auth.uid()
  );

-- Incidents: worker creates and reads own; staff all in org
drop policy if exists incidents_select on public.incidents;
create policy incidents_select on public.incidents
  for select using (
    organization_id::text = auth.jwt()->>'organization_id'
    and (
      (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
      or reported_by_worker_id = auth.uid()
    )
  );

drop policy if exists incidents_insert_worker on public.incidents;
create policy incidents_insert_worker on public.incidents
  for insert with check (
    organization_id::text = auth.jwt()->>'organization_id'
    and reported_by_worker_id = auth.uid()
    and (auth.jwt()->>'role') = 'worker'
  );

drop policy if exists incidents_update_staff on public.incidents;
create policy incidents_update_staff on public.incidents
  for update using (
    organization_id::text = auth.jwt()->>'organization_id'
    and (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
  )
  with check (
    organization_id::text = auth.jwt()->>'organization_id'
    and (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
  );

-- Worker alerts: worker reads/updates own (mark read); staff can insert for workers in org (via service or future policy)
drop policy if exists worker_alerts_select_own on public.worker_alerts;
create policy worker_alerts_select_own on public.worker_alerts
  for select using (
    organization_id::text = auth.jwt()->>'organization_id'
    and worker_id = auth.uid()
  );

drop policy if exists worker_alerts_update_own on public.worker_alerts;
create policy worker_alerts_update_own on public.worker_alerts
  for update using (
    organization_id::text = auth.jwt()->>'organization_id'
    and worker_id = auth.uid()
  )
  with check (
    organization_id::text = auth.jwt()->>'organization_id'
    and worker_id = auth.uid()
  );

-- Coordinators/managers can insert alerts for workers in their org (operational broadcasts)
drop policy if exists worker_alerts_insert_staff on public.worker_alerts;
create policy worker_alerts_insert_staff on public.worker_alerts
  for insert with check (
    organization_id::text = auth.jwt()->>'organization_id'
    and (auth.jwt()->>'role') in ('coordinator', 'manager', 'admin', 'org_admin')
  );

-- Profiles: first insert at onboarding (JWT must include organization_id)
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert with check (
    id = auth.uid()
    and organization_id::text = auth.jwt()->>'organization_id'
  );

-- ---------------------------------------------------------------------------
-- Triggers: copy organization_id from shift / client so worker inserts stay simple
-- (WITH CHECK on RLS runs after BEFORE triggers in PostgreSQL.)
-- ---------------------------------------------------------------------------

create or replace function public.set_org_from_shift_child()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select s.organization_id into strict new.organization_id
  from public.shifts s
  where s.id = new.shift_id;
  return new;
end;
$$;

drop trigger if exists trg_shift_clock_events_org on public.shift_clock_events;
create trigger trg_shift_clock_events_org
  before insert on public.shift_clock_events
  for each row execute function public.set_org_from_shift_child();

drop trigger if exists trg_shift_compliance_logs_org on public.shift_compliance_logs;
create trigger trg_shift_compliance_logs_org
  before insert on public.shift_compliance_logs
  for each row execute function public.set_org_from_shift_child();

create or replace function public.set_org_from_incident_refs()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.shift_id is not null then
    select s.organization_id into strict new.organization_id
    from public.shifts s where s.id = new.shift_id;
  elsif new.client_id is not null then
    select c.organization_id into strict new.organization_id
    from public.clients c where c.id = new.client_id;
  else
    raise exception 'incidents require shift_id or client_id';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_incidents_org on public.incidents;
create trigger trg_incidents_org
  before insert on public.incidents
  for each row execute function public.set_org_from_incident_refs();
