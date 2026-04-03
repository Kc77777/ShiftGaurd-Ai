-- Allow each user to SELECT their own profile row. Without this, the app can get stuck
-- on the login screen: routing reads profiles.role, but RLS only allowed rows where
-- organization_id = auth_organization_id(); any mismatch or bootstrap edge case hid the row.
-- Multiple SELECT policies on one table are OR'd — this does not remove org-scoped staff queries.

drop policy if exists profiles_select_self on public.profiles;

create policy profiles_select_self on public.profiles
  for select using (id = auth.uid());
