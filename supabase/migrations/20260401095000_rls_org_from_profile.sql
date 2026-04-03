-- Use profiles.organization_id + profiles.role for RLS (no custom JWT claims required).
-- Run after worker core (010600) AND manager ops (010900) migrations.
-- Optional: skip if you use a Custom Access Token Hook with organization_id + role in JWT.

-- Self-heal before CREATE FUNCTION: avoids 42703 if starter `profiles` had no organization_id
-- or used US spelling `organization_id`.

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

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete restrict,
  full_name text,
  email text,
  role text,
  team_name text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

do $pre$
begin
  -- Legacy UK column name → US (older scripts or manual DBs)
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'organisation_id'
  )
  and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'organization_id'
  ) then
    alter table public.profiles rename column organisation_id to organization_id;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'organization_id'
  ) then
    alter table public.profiles add column organization_id uuid;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'role'
  ) then
    alter table public.profiles add column role text;
  end if;
end;
$pre$;

do $fk$
begin
  alter table public.profiles
    add constraint profiles_organization_id_fkey
    foreign key (organization_id) references public.organizations (id) on delete restrict;
exception
  when duplicate_object then null;
end;
$fk$;

create or replace function public.auth_organization_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.auth_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

grant execute on function public.auth_organization_id() to authenticated;
grant execute on function public.auth_role() to authenticated;

-- ---------------------------------------------------------------------------
-- Drop JWT-based policies (worker core)
-- ---------------------------------------------------------------------------

drop policy if exists organizations_select_same_org on public.organizations;
drop policy if exists profiles_select_same_org on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists clients_select_staff on public.clients;
drop policy if exists shifts_select on public.shifts;
drop policy if exists shifts_write_staff on public.shifts;
drop policy if exists clock_select on public.shift_clock_events;
drop policy if exists clock_insert_worker on public.shift_clock_events;
drop policy if exists compliance_select on public.shift_compliance_logs;
drop policy if exists compliance_insert_worker on public.shift_compliance_logs;
drop policy if exists compliance_update_worker on public.shift_compliance_logs;
drop policy if exists incidents_select on public.incidents;
drop policy if exists incidents_insert_worker on public.incidents;
drop policy if exists incidents_update_staff on public.incidents;
drop policy if exists worker_alerts_select_own on public.worker_alerts;
drop policy if exists worker_alerts_update_own on public.worker_alerts;
drop policy if exists worker_alerts_insert_staff on public.worker_alerts;

-- ---------------------------------------------------------------------------
-- Drop JWT-based policies (manager ops)
-- ---------------------------------------------------------------------------

drop policy if exists manager_actions_org_isolation on public.manager_actions;
drop policy if exists shift_reassignments_org_isolation on public.shift_reassignments;
drop policy if exists message_threads_org_isolation on public.message_threads;
drop policy if exists messages_org_isolation on public.messages;
drop policy if exists staffing_alerts_org_isolation on public.staffing_alerts;
drop policy if exists ai_suggestions_org_isolation on public.ai_suggestions;
drop policy if exists worker_status_snapshots_org_isolation on public.worker_status_snapshots;
drop policy if exists manager_actions_write_roles on public.manager_actions;
drop policy if exists shift_reassignments_write_roles on public.shift_reassignments;
drop policy if exists staffing_alerts_write_roles on public.staffing_alerts;
drop policy if exists ai_suggestions_write_roles on public.ai_suggestions;

-- ---------------------------------------------------------------------------
-- Recreate: profile-based org + role
-- ---------------------------------------------------------------------------

create policy organizations_select_same_org on public.organizations
  for select using (id = public.auth_organization_id());

create policy profiles_select_same_org on public.profiles
  for select using (organization_id = public.auth_organization_id());

create policy profiles_update_own on public.profiles
  for update using (id = auth.uid() and organization_id = public.auth_organization_id())
  with check (id = auth.uid() and organization_id = public.auth_organization_id());

create policy profiles_insert_own on public.profiles
  for insert with check (
    id = auth.uid()
    and exists (select 1 from public.organizations o where o.id = organization_id)
    and not exists (select 1 from public.profiles p where p.id = auth.uid())
  );

create policy clients_select_staff on public.clients
  for select using (
    organization_id = public.auth_organization_id()
    and (
      public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
      or exists (
        select 1 from public.shifts s
        where s.client_id = clients.id
          and s.worker_id = auth.uid()
          and s.organization_id = clients.organization_id
      )
    )
  );

create policy shifts_select on public.shifts
  for select using (
    organization_id = public.auth_organization_id()
    and (
      public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
      or worker_id = auth.uid()
    )
  );

create policy shifts_write_staff on public.shifts
  for all using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
  )
  with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
  );

create policy clock_select on public.shift_clock_events
  for select using (
    organization_id = public.auth_organization_id()
    and (
      public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
      or worker_id = auth.uid()
    )
  );

create policy clock_insert_worker on public.shift_clock_events
  for insert with check (
    organization_id = public.auth_organization_id()
    and worker_id = auth.uid()
    and public.auth_role() = 'worker'
    and exists (
      select 1 from public.shifts s
      where s.id = shift_id
        and s.worker_id = auth.uid()
        and s.organization_id = public.auth_organization_id()
    )
  );

create policy compliance_select on public.shift_compliance_logs
  for select using (
    organization_id = public.auth_organization_id()
    and (
      public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
      or worker_id = auth.uid()
    )
  );

create policy compliance_insert_worker on public.shift_compliance_logs
  for insert with check (
    organization_id = public.auth_organization_id()
    and worker_id = auth.uid()
    and public.auth_role() = 'worker'
    and exists (
      select 1 from public.shifts s
      where s.id = shift_id
        and s.worker_id = auth.uid()
    )
  );

create policy compliance_update_worker on public.shift_compliance_logs
  for update using (
    organization_id = public.auth_organization_id()
    and worker_id = auth.uid()
  )
  with check (
    organization_id = public.auth_organization_id()
    and worker_id = auth.uid()
  );

create policy incidents_select on public.incidents
  for select using (
    organization_id = public.auth_organization_id()
    and (
      public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
      or reported_by_worker_id = auth.uid()
    )
  );

create policy incidents_insert_worker on public.incidents
  for insert with check (
    organization_id = public.auth_organization_id()
    and reported_by_worker_id = auth.uid()
    and public.auth_role() = 'worker'
  );

create policy incidents_update_staff on public.incidents
  for update using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
  )
  with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
  );

create policy worker_alerts_select_own on public.worker_alerts
  for select using (
    organization_id = public.auth_organization_id()
    and worker_id = auth.uid()
  );

create policy worker_alerts_update_own on public.worker_alerts
  for update using (
    organization_id = public.auth_organization_id()
    and worker_id = auth.uid()
  )
  with check (
    organization_id = public.auth_organization_id()
    and worker_id = auth.uid()
  );

create policy worker_alerts_insert_staff on public.worker_alerts
  for insert with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin')
  );

create policy manager_actions_org_isolation on public.manager_actions
  using (organization_id = public.auth_organization_id())
  with check (organization_id = public.auth_organization_id());

create policy shift_reassignments_org_isolation on public.shift_reassignments
  using (organization_id = public.auth_organization_id())
  with check (organization_id = public.auth_organization_id());

create policy message_threads_org_isolation on public.message_threads
  using (organization_id = public.auth_organization_id())
  with check (organization_id = public.auth_organization_id());

create policy messages_org_isolation on public.messages
  using (organization_id = public.auth_organization_id())
  with check (organization_id = public.auth_organization_id());

create policy staffing_alerts_org_isolation on public.staffing_alerts
  using (organization_id = public.auth_organization_id())
  with check (organization_id = public.auth_organization_id());

create policy ai_suggestions_org_isolation on public.ai_suggestions
  using (organization_id = public.auth_organization_id())
  with check (organization_id = public.auth_organization_id());

create policy worker_status_snapshots_org_isolation on public.worker_status_snapshots
  using (organization_id = public.auth_organization_id())
  with check (organization_id = public.auth_organization_id());

create policy manager_actions_write_roles on public.manager_actions
  for all
  using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('manager', 'coordinator', 'admin', 'org_admin')
  )
  with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('manager', 'coordinator', 'admin', 'org_admin')
  );

create policy shift_reassignments_write_roles on public.shift_reassignments
  for all
  using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('manager', 'coordinator', 'admin', 'org_admin')
  )
  with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('manager', 'coordinator', 'admin', 'org_admin')
  );

create policy staffing_alerts_write_roles on public.staffing_alerts
  for all
  using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('manager', 'coordinator', 'admin', 'org_admin')
  )
  with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('manager', 'coordinator', 'admin', 'org_admin')
  );

create policy ai_suggestions_write_roles on public.ai_suggestions
  for all
  using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('manager', 'coordinator', 'admin', 'org_admin')
  )
  with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('manager', 'coordinator', 'admin', 'org_admin')
  );
