-- MessFinder AI: Safe Server-Side Auth -> public.users Profile Sync Trigger & Table Grants
-- Run this AFTER 20261201_rls_role_authorization.sql in Supabase Dashboard -> SQL Editor.
--
-- Why this migration is needed:
-- 1. Ensures new signups in auth.users create/sync a row in public.users with
--    role strictly constrained to 'student' or 'pending_owner' (never 'owner' or 'admin').
-- 2. Safely overrides any pre-existing default trigger that hardcoded 'student' for
--    pending_owner signups during account creation.
-- 3. Ensures table-level GRANT privileges match the RLS policies from 20261201_rls_role_authorization.sql.

-- Required table privileges for RLS-protected access
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.messes, public.menus, public.mess_status, public.reference_locations, public.reviews, public.mess_quality_history TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.users TO authenticated;
GRANT UPDATE, INSERT, DELETE ON public.messes, public.menus, public.mess_status TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_preferences, public.saved_messes, public.learned_preferences, public.recommendations, public.notifications, public.feedback TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.data_sources, public.reference_locations, public.mess_quality_history TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe_role text;
BEGIN
  safe_role := CASE
    WHEN COALESCE(NEW.raw_user_meta_data->>'role', '') = 'pending_owner' THEN 'pending_owner'
    ELSE 'student'
  END;

  INSERT INTO public.users (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'phone', '')), ''),
    safe_role
  )
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = COALESCE(EXCLUDED.full_name, public.users.full_name),
    phone = COALESCE(EXCLUDED.phone, public.users.phone),
    role = CASE
      WHEN public.users.role = 'student' AND safe_role = 'pending_owner' THEN 'pending_owner'
      ELSE public.users.role
    END,
    updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();
