# Supabase database (ShiftGuard)

This directory is the **standard Supabase CLI layout** at the **git repository root**, so the hosted **GitHub integration** and `supabase db push` both pick up migrations from `supabase/migrations/`.

## Connect Supabase to this Git repo

1. In [Supabase Dashboard](https://supabase.com/dashboard) open your project.
2. Go to **Project Settings → Integrations** (or **Database → Migrations**, depending on your UI) and connect **GitHub**.
3. Choose this repository and branch (e.g. `main`).
4. Set the **Supabase directory** to the repo root (or `./supabase` if the UI asks for a path relative to root—migrations must resolve to `supabase/migrations/*.sql`).

After you merge migration files, Supabase runs new migrations against the linked project. **Linking Git does not repair a broken schema by itself**—fixes are the SQL files in `migrations/`; Git only applies them when you push/merge.

## Local CLI (optional)

From the **repository root**:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

`project_id` in `config.toml` is for **local** stacks; your **remote** project is chosen by `link --project-ref`.

## Migration order

Run in filename order (prefix timestamps enforce this):

1. `20260401060000_worker_core_schema.sql`
2. `20260401090000_manager_operations_foundation.sql`
3. `20260401095000_rls_org_from_profile.sql` (recommended profile-based RLS)
4. `20260401110000_ensure_profiles_shiftguard_columns.sql` only if `profiles` was created by a Supabase starter and columns are missing
5. `20260402120000_profiles_select_own.sql` — lets each user read their own `profiles` row (fixes post-login routing when RLS blocked the first read)

### Error: `column "organization_id" does not exist`

Usually **`public.profiles` already existed** (Supabase starter), so the worker migration never added **`organization_id`**, or the column is still named **`organisation_id`** (legacy UK spelling).

**Fix:** run `20260401110000_ensure_profiles_shiftguard_columns.sql`, then run `20260401095000_rls_org_from_profile.sql` again—or re-run `010950` only; its self-heal renames legacy columns and adds missing ones before `auth_organization_id()` is created.

## JWT claims (only if you skip migration 010950)

Policies in the first two migrations expect **`auth.jwt()`** to include `organization_id` and `role`. If you use `010950`, org and role come from **`public.profiles`** instead.
