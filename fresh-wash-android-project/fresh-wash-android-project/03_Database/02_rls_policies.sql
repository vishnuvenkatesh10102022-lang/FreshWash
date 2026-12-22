-- =============================================================================
-- Fresh Wash (@Hindustan) — Hostel Laundry Tracker
-- 02_rls_policies.sql : Row Level Security Policies for Supabase
-- =============================================================================

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laundry_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laundry_status_logs ENABLE ROW LEVEL SECURITY;

-- Helper functions to identify caller role via Supabase Auth
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins WHERE auth_user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (SELECT 1 FROM public.staff WHERE auth_user_id = auth.uid() AND is_active = TRUE);
$$;

-- Students policies
CREATE POLICY "Students can view own profile"
  ON public.students FOR SELECT
  USING (auth_user_id = auth.uid() OR public.is_staff() OR public.is_admin());

CREATE POLICY "Students can update own profile"
  ON public.students FOR UPDATE
  USING (auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());

-- Staff policies
CREATE POLICY "Staff and Admins can view staff"
  ON public.staff FOR SELECT
  USING (auth_user_id = auth.uid() OR public.is_admin() OR auth.role() = 'authenticated');

CREATE POLICY "Admins manage staff"
  ON public.staff FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Admins policies
CREATE POLICY "Admins view own or admin list"
  ON public.admins FOR SELECT
  USING (auth_user_id = auth.uid() OR public.is_admin());

-- Laundry Records policies
CREATE POLICY "Students view own laundry records"
  ON public.laundry_records FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = laundry_records.student_id
        AND s.auth_user_id = auth.uid()
    )
    OR public.is_staff()
    OR public.is_admin()
  );

CREATE POLICY "Students can submit new laundry requests"
  ON public.laundry_records FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = laundry_records.student_id
        AND s.auth_user_id = auth.uid()
    )
  );

CREATE POLICY "Staff and Admins can update laundry records"
  ON public.laundry_records FOR UPDATE
  USING (public.is_staff() OR public.is_admin())
  WITH CHECK (public.is_staff() OR public.is_admin());

CREATE POLICY "Admins can delete laundry records"
  ON public.laundry_records FOR DELETE
  USING (public.is_admin());

-- Status Audit Logs policies
CREATE POLICY "Read status logs for visible records"
  ON public.laundry_status_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.laundry_records lr
      LEFT JOIN public.students s ON s.id = lr.student_id
      WHERE lr.id = laundry_status_logs.record_id
        AND (s.auth_user_id = auth.uid() OR public.is_staff() OR public.is_admin())
    )
  );

CREATE POLICY "Authenticated users insert status logs"
  ON public.laundry_status_logs FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');
