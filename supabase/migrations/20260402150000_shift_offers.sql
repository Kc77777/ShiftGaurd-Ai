-- Shift offers: staff invite workers to open shifts; worker accepts/declines via RPC (fills shift on accept).

create table if not exists public.shift_offers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  shift_id uuid not null references public.shifts (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  offered_by_user_id uuid references auth.users (id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  personal_message text,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create unique index if not exists shift_offers_one_pending_per_shift_worker
  on public.shift_offers (shift_id, worker_id)
  where status = 'pending';

create index if not exists idx_shift_offers_worker_pending
  on public.shift_offers (worker_id, created_at desc)
  where status = 'pending';

create index if not exists idx_shift_offers_org_shift
  on public.shift_offers (organization_id, shift_id);

alter table public.shift_offers enable row level security;

drop policy if exists shift_offers_select on public.shift_offers;
create policy shift_offers_select on public.shift_offers
  for select using (
    organization_id = public.auth_organization_id()
    and (
      worker_id = auth.uid()
      or public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin', 'supervisor')
    )
  );

drop policy if exists shift_offers_insert_staff on public.shift_offers;
create policy shift_offers_insert_staff on public.shift_offers
  for insert with check (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin', 'supervisor')
  );

drop policy if exists shift_offers_update_staff on public.shift_offers;
create policy shift_offers_update_staff on public.shift_offers
  for update using (
    organization_id = public.auth_organization_id()
    and public.auth_role() in ('coordinator', 'manager', 'admin', 'org_admin', 'supervisor')
  )
  with check (organization_id = public.auth_organization_id());

-- Only unfilled shifts (no worker yet) can receive offers
create or replace function public.shift_offers_enforce_open_shift()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = new.worker_id
      and p.organization_id = new.organization_id
      and p.role = 'worker'
  ) then
    raise exception 'Offers can only be sent to workers in your organisation.';
  end if;
  if exists (
    select 1 from public.shifts s
    where s.id = new.shift_id
      and s.organization_id = new.organization_id
      and s.worker_id is not null
  ) then
    raise exception 'This shift already has someone assigned. Clear the assignment first or pick another shift.';
  end if;
  return NEW;
end;
$$;

drop trigger if exists tr_shift_offers_enforce_open on public.shift_offers;
create trigger tr_shift_offers_enforce_open
  before insert on public.shift_offers
  for each row execute function public.shift_offers_enforce_open_shift();

create or replace function public.accept_shift_offer(offer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.shift_offers%rowtype;
  s public.shifts%rowtype;
begin
  select * into o from public.shift_offers where id = offer_id for update;
  if not found then
    raise exception 'Offer not found';
  end if;
  if o.worker_id <> auth.uid() then
    raise exception 'This offer was sent to another team member';
  end if;
  if o.status <> 'pending' then
    raise exception 'This offer is no longer available';
  end if;

  select * into s from public.shifts where id = o.shift_id for update;
  if not found or s.organization_id <> o.organization_id then
    raise exception 'Shift is no longer valid';
  end if;
  if s.worker_id is not null and s.worker_id <> o.worker_id then
    raise exception 'Someone else was assigned to this shift';
  end if;

  update public.shifts
  set worker_id = o.worker_id, status = 'scheduled', updated_at = now()
  where id = o.shift_id;

  update public.shift_offers
  set status = 'cancelled', responded_at = coalesce(responded_at, now())
  where shift_id = o.shift_id and id <> offer_id and status = 'pending';

  update public.shift_offers
  set status = 'accepted', responded_at = now()
  where id = offer_id;
end;
$$;

create or replace function public.decline_shift_offer(offer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  update public.shift_offers
  set status = 'declined', responded_at = now()
  where id = offer_id
    and worker_id = auth.uid()
    and status = 'pending';
  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'Unable to decline this offer';
  end if;
end;
$$;

grant execute on function public.accept_shift_offer(uuid) to authenticated;
grant execute on function public.decline_shift_offer(uuid) to authenticated;
