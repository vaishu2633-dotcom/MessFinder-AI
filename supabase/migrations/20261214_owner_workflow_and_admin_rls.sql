-- MessFinder AI: Owner Registration, Applications, Onboarding, Storage & Hardened RLS
-- Apply this migration in Supabase Dashboard -> SQL Editor AFTER 20261201_rls_role_authorization.sql.
-- Safe & non-destructive: preserves all existing 14 mess records, users, and reference_locations.

-- ============================================================================
-- 1. Required table-level grants for authenticated / anon roles
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.messes, public.menus, public.mess_status, public.reference_locations, public.reviews, public.mess_quality_history TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.users TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.messes, public.menus, public.mess_status TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_preferences, public.saved_messes, public.learned_preferences, public.recommendations, public.notifications, public.feedback, public.reviews TO authenticated;

-- ============================================================================
-- 2. Dedicated public.owner_applications Table
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.owner_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  owner_name text NOT NULL,
  mess_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  campus_area text,
  additional_notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason text,
  reviewed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT owner_applications_owner_id_unique UNIQUE (owner_id)
);

CREATE INDEX IF NOT EXISTS idx_owner_applications_status ON public.owner_applications(status);
CREATE INDEX IF NOT EXISTS idx_owner_applications_created_at ON public.owner_applications(created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.owner_applications TO authenticated;
ALTER TABLE public.owner_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners read own application or admins read all" ON public.owner_applications;
CREATE POLICY "Owners read own application or admins read all"
  ON public.owner_applications FOR SELECT
  USING (auth.uid() = owner_id OR public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Authenticated users insert own pending application" ON public.owner_applications;
CREATE POLICY "Authenticated users insert own pending application"
  ON public.owner_applications FOR INSERT
  WITH CHECK (
    auth.uid() = owner_id
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "Only admins update owner applications" ON public.owner_applications;
CREATE POLICY "Only admins update owner applications"
  ON public.owner_applications FOR UPDATE
  USING (public.get_my_role() = 'admin' AND owner_id <> auth.uid())
  WITH CHECK (public.get_my_role() = 'admin' AND owner_id <> auth.uid());

DROP POLICY IF EXISTS "Only admins delete owner applications" ON public.owner_applications;
CREATE POLICY "Only admins delete owner applications"
  ON public.owner_applications FOR DELETE
  USING (public.get_my_role() = 'admin');

-- ============================================================================
-- 3. Safe Onboarding Columns on public.messes & public.menus
-- ============================================================================
ALTER TABLE public.messes
  ADD COLUMN IF NOT EXISTS nearby_landmark text,
  ADD COLUMN IF NOT EXISTS meal_availability text;

ALTER TABLE public.menus
  ADD COLUMN IF NOT EXISTS food_name text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS veg_nonveg text,
  ADD COLUMN IF NOT EXISTS available_days text[],
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS is_available boolean DEFAULT true;

-- ============================================================================
-- 4. Private Owner Verification Documents Table & Storage Bucket
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.owner_verification_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  mess_id uuid REFERENCES public.messes(id) ON DELETE CASCADE,
  document_type text NOT NULL CHECK (document_type IN ('fssai_licence', 'business_verification', 'other')),
  file_name text NOT NULL,
  file_path text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes integer NOT NULL,
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  admin_notes text,
  reviewed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_owner_docs_owner_id ON public.owner_verification_documents(owner_id);
CREATE INDEX IF NOT EXISTS idx_owner_docs_mess_id ON public.owner_verification_documents(mess_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.owner_verification_documents TO authenticated;
ALTER TABLE public.owner_verification_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners read own documents or admins read all" ON public.owner_verification_documents;
CREATE POLICY "Owners read own documents or admins read all"
  ON public.owner_verification_documents FOR SELECT
  USING (auth.uid() = owner_id OR public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Approved owners upload own pending documents" ON public.owner_verification_documents;
CREATE POLICY "Approved owners upload own pending documents"
  ON public.owner_verification_documents FOR INSERT
  WITH CHECK (
    auth.uid() = owner_id
    AND public.get_my_role() IN ('owner', 'admin')
    AND verification_status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "Only admins verify or update documents" ON public.owner_verification_documents;
CREATE POLICY "Only admins verify or update documents"
  ON public.owner_verification_documents FOR UPDATE
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Owners delete own pending docs or admins delete any" ON public.owner_verification_documents;
CREATE POLICY "Owners delete own pending docs or admins delete any"
  ON public.owner_verification_documents FOR DELETE
  USING (
    public.get_my_role() = 'admin'
    OR (auth.uid() = owner_id AND public.get_my_role() = 'owner' AND verification_status = 'pending')
  );

-- Private Supabase Storage bucket for owner verification licences (never public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'owner-documents',
  'owner-documents',
  false,
  5242880,
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['application/pdf', 'image/jpeg', 'image/png'];

DROP POLICY IF EXISTS "Approved owners upload to own private folder" ON storage.objects;
CREATE POLICY "Approved owners upload to own private folder"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'owner-documents'
    AND public.get_my_role() IN ('owner', 'admin')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Owners read own private docs or admins read all" ON storage.objects;
CREATE POLICY "Owners read own private docs or admins read all"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'owner-documents'
    AND (
      public.get_my_role() = 'admin'
      OR (public.get_my_role() = 'owner' AND (storage.foldername(name))[1] = auth.uid()::text)
    )
  );

DROP POLICY IF EXISTS "Owners delete own private docs or admins delete any" ON storage.objects;
CREATE POLICY "Owners delete own private docs or admins delete any"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'owner-documents'
    AND (
      public.get_my_role() = 'admin'
      OR (public.get_my_role() = 'owner' AND (storage.foldername(name))[1] = auth.uid()::text)
    )
  );

-- ============================================================================
-- 5. Hardened Mess Visibility & Approved-Owner Onboarding RLS
-- ============================================================================
-- Trigger guard: approved owners cannot self-verify or publish unverified listings
CREATE OR REPLACE FUNCTION public.prevent_owner_self_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND public.get_my_role() IS DISTINCT FROM 'admin' THEN
    IF TG_OP = 'INSERT' THEN
      IF COALESCE(NEW.verification_status, 'pending') IS DISTINCT FROM 'pending' THEN
        RAISE EXCEPTION 'Security error: only administrators may set verification_status.';
      END IF;
      IF COALESCE(NEW.status, 'pending_review') = 'active' THEN
        RAISE EXCEPTION 'Security error: newly created owner messes must start as draft or pending_review.';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
        RAISE EXCEPTION 'Security error: only administrators may change verification_status.';
      END IF;
      IF NEW.status = 'active' AND COALESCE(OLD.verification_status, 'pending') <> 'verified' THEN
        RAISE EXCEPTION 'Security error: only administrator-verified messes can be set active.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_owner_self_verification ON public.messes;
CREATE TRIGGER trg_prevent_owner_self_verification
  BEFORE INSERT OR UPDATE ON public.messes
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_owner_self_verification();

-- Replace messes policies safely so approved owners can onboard drafts/pending_review
-- while students/public ONLY see active verified messes
DROP POLICY IF EXISTS "Public read messes" ON public.messes;
DROP POLICY IF EXISTS "Only admins can insert messes" ON public.messes;
DROP POLICY IF EXISTS "Admins or approved owners update own messes" ON public.messes;

CREATE POLICY "Public reads active verified messes; owners and admins read own/all"
  ON public.messes FOR SELECT
  USING (
    (COALESCE(status, 'active') = 'active' AND COALESCE(verification_status, 'verified') = 'verified')
    OR public.get_my_role() = 'admin'
    OR (public.get_my_role() = 'owner' AND owner_id = auth.uid())
  );

CREATE POLICY "Admins or approved owners insert own mess for review"
  ON public.messes FOR INSERT
  WITH CHECK (
    public.get_my_role() = 'admin'
    OR (
      public.get_my_role() = 'owner'
      AND owner_id = auth.uid()
      AND COALESCE(status, 'pending_review') IN ('draft', 'pending_review')
      AND COALESCE(verification_status, 'pending') = 'pending'
    )
  );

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

-- Ensure notifications allow admins to notify owners cleanly
DROP POLICY IF EXISTS "Users manage own notifications" ON public.notifications;
CREATE POLICY "Users read/update own notifications or admins manage all"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR public.get_my_role() = 'admin');

CREATE POLICY "Users mark own notifications read or admins update"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id OR public.get_my_role() = 'admin')
  WITH CHECK (auth.uid() = user_id OR public.get_my_role() = 'admin');

CREATE POLICY "Only admins or system insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (public.get_my_role() = 'admin');

-- ============================================================================
-- 6. Server-Side Signup Trigger Creating Profile + Owner Application Atomically
-- ============================================================================
-- Works reliably both when email confirmation is enabled (no session) and disabled.
-- Idempotent via ON CONFLICT (id) / ON CONFLICT (owner_id).
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  safe_role text;
  meta_name text;
  meta_phone text;
  meta_mess text;
  meta_area text;
  meta_notes text;
BEGIN
  safe_role := CASE
    WHEN COALESCE(NEW.raw_user_meta_data->>'role', '') = 'pending_owner' THEN 'pending_owner'
    ELSE 'student'
  END;

  meta_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  meta_phone := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'phone', '')), '');
  meta_mess := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'mess_name', '')), '');
  meta_area := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'campus_area', '')), '');
  meta_notes := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'owner_notes', '')), '');

  INSERT INTO public.users (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    meta_name,
    meta_phone,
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

  IF safe_role = 'pending_owner' THEN
    INSERT INTO public.owner_applications (
      owner_id,
      owner_name,
      mess_name,
      email,
      phone,
      campus_area,
      additional_notes,
      status
    )
    VALUES (
      NEW.id,
      COALESCE(meta_name, COALESCE(NEW.email, 'Mess Owner Applicant')),
      COALESCE(meta_mess, 'Unnamed Campus Mess'),
      COALESCE(NEW.email, ''),
      COALESCE(meta_phone, ''),
      meta_area,
      meta_notes,
      'pending'
    )
    ON CONFLICT (owner_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- ============================================================================
-- 7. Atomic Admin RPC: Approve or Reject Owner Application
-- ============================================================================
CREATE OR REPLACE FUNCTION public.admin_review_owner_application(
  p_application_id uuid,
  p_decision text,
  p_rejection_reason text DEFAULT NULL
)
RETURNS public.owner_applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid;
  v_app public.owner_applications;
  v_next_user_role text;
  v_notif_title text;
  v_notif_message text;
BEGIN
  v_admin_id := auth.uid();
  IF v_admin_id IS NULL OR public.get_my_role() IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Authorization error: only verified administrators may review owner applications.';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid decision: must be approved or rejected.';
  END IF;

  IF p_decision = 'rejected' AND NULLIF(TRIM(COALESCE(p_rejection_reason, '')), '') IS NULL THEN
    RAISE EXCEPTION 'A rejection reason is required when rejecting an application.';
  END IF;

  SELECT * INTO v_app
  FROM public.owner_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Owner application not found.';
  END IF;

  IF v_app.owner_id = v_admin_id THEN
    RAISE EXCEPTION 'Security error: an administrator cannot approve or reject their own application.';
  END IF;

  v_next_user_role := CASE WHEN p_decision = 'approved' THEN 'owner' ELSE 'rejected_owner' END;

  UPDATE public.owner_applications
  SET
    status = p_decision,
    rejection_reason = CASE WHEN p_decision = 'rejected' THEN TRIM(p_rejection_reason) ELSE NULL END,
    reviewed_by = v_admin_id,
    reviewed_at = NOW(),
    updated_at = NOW()
  WHERE id = p_application_id
  RETURNING * INTO v_app;

  UPDATE public.users
  SET
    role = v_next_user_role,
    updated_at = NOW()
  WHERE id = v_app.owner_id;

  IF p_decision = 'approved' THEN
    v_notif_title := 'Mess Owner Application Approved';
    v_notif_message := 'Congratulations! Your mess owner application for "' || v_app.mess_name || '" has been approved. Open the Owner Portal to complete your 6-step mess onboarding.';
  ELSE
    v_notif_title := 'Mess Owner Application Rejected';
    v_notif_message := 'Your mess owner application for "' || v_app.mess_name || '" was not approved. Reason: ' || TRIM(p_rejection_reason);
  END IF;

  INSERT INTO public.notifications (user_id, title, message, notification_type, is_read)
  VALUES (
    v_app.owner_id,
    v_notif_title,
    v_notif_message,
    CASE WHEN p_decision = 'approved' THEN 'owner_approved' ELSE 'owner_rejected' END,
    false
  );

  RETURN v_app;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_owner_application(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_review_owner_application(uuid, text, text) TO authenticated;
