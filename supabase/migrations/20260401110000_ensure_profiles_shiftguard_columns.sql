-- FIX: ERROR 42703 column "organization_id" does not exist
--
-- Common causes:
-- 1) Starter public.profiles existed → CREATE TABLE IF NOT EXISTS was skipped.
-- 2) Legacy UK column `organisation_id` → rename to `organization_id` for RLS and app code.
--
-- Run this in SQL Editor, then re-run 20260401095000_rls_org_from_profile.sql if needed.

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- UK → US spelling on profiles (legacy migrations)
do $rename$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'organisation_id'
  )
  and not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'organization_id'
  ) then
    alter table public.profiles rename column organisation_id to organization_id;
  end if;
end;
$rename$;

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

-- Force-add tenant column if still missing (avoids ADD COLUMN IF NOT EXISTS edge cases)
do $add$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'profiles'
  )
  and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'organization_id'
  ) then
    alter table public.profiles add column organization_id uuid;
  end if;
end;
$add$;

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
