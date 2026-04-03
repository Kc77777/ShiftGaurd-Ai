-- Sick-cover agent: broadcast to free workers; first accept wins; others get superseded + follow-up alert.

alter table public.worker_alerts add column if not exists metadata jsonb not null default '{}'::jsonb;

-- Weekly availability template: {"0":[[9,17],[18,20]],"1":[[8,16]]} — day 0=Sun, hours as decimals (9=9am, 17.5=5:30pm). Empty {} = not set (candidates still considered if no roster conflict).
alter table public.profiles add column if not exists availability_weekly jsonb not null default '{}'::jsonb;

-- ---------------------------------------------------------------------------
-- Sick cover requests & per-worker invites
-- ---------------------------------------------------------------------------

create table if not exists public.sick_cover_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  shift_id uuid not null references public.shifts (id) on delete cascade,
  sick_worker_id uuid references public.profiles (id) on delete set null,
  initiated_by_user_id uuid not null references auth.users (id) on delete restrict,
  status text not null default 'notifying'
    check (status in ('draft', 'notifying', 'filled', 'cancelled')),
  filled_by_worker_id uuid references public.profiles (id) on delete set null,
  filled_at timestamptz,
  broadcast_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sick_cover_requests_org on public.sick_cover_requests (organization_id, created_at desc);
create index if not exists idx_sick_cover_requests_shift on public.sick_cover_requests (shift_id);

create table if not exists public.sick_cover_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  request_id uuid not null references public.sick_cover_requests (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  alert_id uuid references public.worker_alerts (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'superseded')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create unique index if not exists sick_cover_invites_one_pending
  on public.sick_cover_invites (request_id, worker_id)
  where status = 'pending';

create index if not exists idx_sick_cover_invites_worker_pending
  on public.sick_cover_invites (worker_id, created_at desc)
  where status = 'pending';

alter table public.sick_cover_requests enable row level security;
alter table public.sick_cover_invites enable row level security;

drop policy if exists sick_cover_requests_staff on public.sick_cover_requests;
create policy sick_cover_requests_staff on public.sick_cover_requests
  for all using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin', 'supervisor')
  )
  with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin', 'supervisor')
  );

drop policy if exists sick_cover_invites_staff on public.sick_cover_invites;
create policy sick_cover_invites_staff on public.sick_cover_invites
  for all using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin', 'supervisor')
  )
  with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin', 'supervisor')
  );

drop policy if exists sick_cover_invites_select_own on public.sick_cover_invites;
create policy sick_cover_invites_select_own on public.sick_cover_invites
  for select using (
    organization_id = public.auth_organization_id()
    and worker_id = auth.uid()
  );

-- Staff-only candidate list (no overlapping shifts; excludes sick worker)
create or replace function public.list_sick_cover_candidates(p_shift_id uuid, p_exclude_worker_id uuid default null)
returns table (
  worker_id uuid,
  full_name text,
  availability_weekly jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_start timestamptz;
  v_end timestamptz;
  v_default_exclude uuid;
begin
  if public.auth_role() is null
     or public.auth_role() not in ('coordinator', 'manager', 'admin', 'org_admin', 'supervisor') then
    raise exception 'Not allowed';
  end if;

  select s.organization_id, s.start_at, s.end_at, s.worker_id
  into v_org, v_start, v_end, v_default_exclude
  from public.shifts s
  where s.id = p_shift_id;

  if v_org is null or v_org <> public.auth_organization_id() then
    raise exception 'Shift not found';
  end if;

  return query
  select p.id, p.full_name, p.availability_weekly
  from public.profiles p
  where p.organization_id = v_org
    and p.role = 'worker'
    and (
      coalesce(p_exclude_worker_id, v_default_exclude) is null
      or p.id <> coalesce(p_exclude_worker_id, v_default_exclude)
    )
    and not exists (
      select 1
      from public.shifts s2
      where s2.worker_id = p.id
        and s2.organization_id = v_org
        and s2.status not in ('cancelled')
        and s2.start_at < v_end
        and s2.end_at > v_start
    );
end;
$$;

grant execute on function public.list_sick_cover_candidates(uuid, uuid) to authenticated;

create or replace function public.accept_sick_cover_invite(p_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.sick_cover_invites%rowtype;
  req public.sick_cover_requests%rowtype;
  wid uuid;
begin
  select * into inv from public.sick_cover_invites where id = p_invite_id for update;
  if not found then raise exception 'Invite not found'; end if;
  if inv.worker_id <> auth.uid() then raise exception 'Not your invite'; end if;
  if inv.status <> 'pending' then raise exception 'This invite is no longer active'; end if;

  select * into req from public.sick_cover_requests where id = inv.request_id for update;
  if not found then raise exception 'Request missing'; end if;
  if req.status <> 'notifying' then raise exception 'This cover request is already closed'; end if;

  wid := auth.uid();

  update public.shifts
  set worker_id = wid, status = 'scheduled', updated_at = now()
  where id = req.shift_id and organization_id = req.organization_id;

  update public.sick_cover_invites
  set status = 'accepted', responded_at = now()
  where id = p_invite_id;

  update public.sick_cover_invites
  set status = 'superseded', responded_at = coalesce(responded_at, now())
  where request_id = req.request_id and id <> p_invite_id and status = 'pending';

  update public.sick_cover_requests
  set status = 'filled', filled_by_worker_id = wid, filled_at = now(), updated_at = now()
  where id = req.request_id;

  insert into public.worker_alerts (organization_id, worker_id, title, body, severity, metadata)
  select
    i.organization_id,
    i.worker_id,
    'Cover filled',
    'Another teammate accepted this shift. No action needed — thank you for being ready to help.',
    'info',
    jsonb_build_object('kind', 'sick_cover_closed', 'request_id', req.id::text)
  from public.sick_cover_invites i
  where i.request_id = req.id
    and i.status = 'superseded'
    and i.worker_id is not null;
end;
$$;

create or replace function public.decline_sick_cover_invite(p_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  update public.sick_cover_invites
  set status = 'declined', responded_at = now()
  where id = p_invite_id
    and worker_id = auth.uid()
    and status = 'pending';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Unable to decline'; end if;
end;
$$;

grant execute on function public.accept_sick_cover_invite(uuid) to authenticated;
grant execute on function public.decline_sick_cover_invite(uuid) to authenticated;

