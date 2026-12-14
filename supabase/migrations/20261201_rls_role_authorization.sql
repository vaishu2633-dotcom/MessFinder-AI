-- MessFinder AI: Hardened Role-Based Row Level Security (RLS) & Trigger Guard
-- Apply this script in your Supabase Dashboard -> SQL Editor.
-- Note: Preserves all existing tables and data (all 14 messes and reference_locations stay untouched).

-- ============================================================================
-- 1. Drop ALL pre-existing policies on target tables so no leftover
--    permissive policy (e.g. "Enable access for all") can bypass role checks.
-- ============================================================================
DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'users',
        'messes',
        'menus',
        'mess_status',
        'mess_quality_history',
        'student_preferences',
        'learned_preferences',
        'saved_messes',
        'reviews',
        'feedback',
        'recommendations',
        'notifications',
        'data_sources',
        'reference_locations'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- ============================================================================
-- 2. Security-definer helper to read authenticated user's trusted DB role
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;

-- ============================================================================
-- 3. Trigger Guard: Prevent non-admins from changing `role` on public.users
--    Allows service_role / SQL Editor (auth.uid() IS NULL) and verified admins.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Allow privileged SQL Editor / service_role operations where auth.uid() is NULL
    -- or requests authenticated as a verified admin.
    IF auth.uid() IS NOT NULL AND public.get_my_role() IS DISTINCT FROM 'admin' THEN
      RAISE EXCEPTION 'Security error: only administrators may modify account roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_non_admin_role_change ON public.users;
CREATE TRIGGER trg_prevent_non_admin_role_change
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_non_admin_role_change();

-- ============================================================================
-- 4. public.users RLS Policies
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own profile or admin reads all"
  ON public.users FOR SELECT
  USING (auth.uid() = id OR public.get_my_role() = 'admin');

-- Public signup may ONLY create 'student' or 'pending_owner' for auth.uid()
CREATE POLICY "Users insert own non-privileged profile"
  ON public.users FOR INSERT
  WITH CHECK (
    auth.uid() = id
    AND role IN ('student', 'pending_owner')
  );

CREATE POLICY "Users update own safe fields or admin updates any"
  ON public.users FOR UPDATE
  USING (auth.uid() = id OR public.get_my_role() = 'admin')
  WITH CHECK (
    public.get_my_role() = 'admin'
    OR (
      auth.uid() = id
      AND role IS NOT DISTINCT FROM public.get_my_role()
    )
  );

CREATE POLICY "Only admins can delete users"
  ON public.users FOR DELETE
  USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 5. public.messes, public.menus, public.mess_status RLS Policies
--    Public read; ONLY Admin or Approved Owner ('owner') of that mess can edit.
--    Students, pending_owner, rejected_owner, and anon cannot write.
-- ============================================================================
ALTER TABLE public.messes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read messes"
  ON public.messes FOR SELECT
  USING (true);

CREATE POLICY "Only admins can insert messes"
  ON public.messes FOR INSERT
  WITH CHECK (public.get_my_role() = 'admin');

CREATE POLICY "Admins or approved owners update own messes"
  ON public.messes FOR UPDATE
  USING (
    public.get_my_role() = 'admin'
    OR (public.get_my_role() = 'owner' AND owner_id = auth.uid())
  )
  WITH CHECK (
    public.get_my_role() = 'admin'
    OR (public.get_my_role() = 'owner' AND owner_id = auth.uid())
  );

CREATE POLICY "Only admins can delete messes"
  ON public.messes FOR DELETE
  USING (public.get_my_role() = 'admin');

ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read menus"
  ON public.menus FOR SELECT
  USING (true);

CREATE POLICY "Admins or approved mess owners manage menus"
  ON public.menus FOR ALL
  USING (
    public.get_my_role() = 'admin'
    OR (
      public.get_my_role() = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.messes m
        WHERE m.id = mess_id AND m.owner_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.get_my_role() = 'admin'
    OR (
      public.get_my_role() = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.messes m
        WHERE m.id = mess_id AND m.owner_id = auth.uid()
      )
    )
  );

ALTER TABLE public.mess_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read mess status"
  ON public.mess_status FOR SELECT
  USING (true);

CREATE POLICY "Admins or approved mess owners manage mess status"
  ON public.mess_status FOR ALL
  USING (
    public.get_my_role() = 'admin'
    OR (
      public.get_my_role() = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.messes m
        WHERE m.id = mess_id AND m.owner_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.get_my_role() = 'admin'
    OR (
      public.get_my_role() = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.messes m
        WHERE m.id = mess_id AND m.owner_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- 6. Student Personal Data Tables (strict owner-only access: auth.uid() = user_id)
-- ============================================================================
ALTER TABLE public.student_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students manage own preferences"
  ON public.student_preferences FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.saved_messes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students manage own saved messes"
  ON public.saved_messes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.learned_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students view own learned preferences"
  ON public.learned_preferences FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students view own recommendations"
  ON public.recommendations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 7. Reviews & Feedback
-- ============================================================================
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read reviews"
  ON public.reviews FOR SELECT
  USING (true);

CREATE POLICY "Students insert own reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Students update/delete own reviews or admin"
  ON public.reviews FOR UPDATE
  USING (auth.uid() = user_id OR public.get_my_role() = 'admin')
  WITH CHECK (auth.uid() = user_id OR public.get_my_role() = 'admin');

CREATE POLICY "Students delete own reviews or admin"
  ON public.reviews FOR DELETE
  USING (auth.uid() = user_id OR public.get_my_role() = 'admin');

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own feedback or admin reads all"
  ON public.feedback FOR SELECT
  USING (auth.uid() = user_id OR public.get_my_role() = 'admin');

CREATE POLICY "Students submit own feedback"
  ON public.feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Only admins manage feedback"
  ON public.feedback FOR UPDATE
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

CREATE POLICY "Only admins delete feedback"
  ON public.feedback FOR DELETE
  USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 8. Admin / Reference Tables
-- ============================================================================
ALTER TABLE public.reference_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read reference locations"
  ON public.reference_locations FOR SELECT
  USING (true);

CREATE POLICY "Only admins modify reference locations"
  ON public.reference_locations FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

ALTER TABLE public.mess_quality_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read quality history"
  ON public.mess_quality_history FOR SELECT
  USING (true);

CREATE POLICY "Only admins modify quality history"
  ON public.mess_quality_history FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

ALTER TABLE public.data_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins access data sources"
  ON public.data_sources FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');
