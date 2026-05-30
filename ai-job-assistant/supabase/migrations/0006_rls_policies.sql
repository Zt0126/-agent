-- 0006: RLS policies — enable on all tables, user-scoped + admin bypass

-- =====================================================
-- Admin check function
-- =====================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- =====================================================
-- profiles
-- =====================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_any" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "admin_all_profiles" ON public.profiles
  FOR ALL USING (is_admin());

-- =====================================================
-- resumes
-- =====================================================
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "resumes_select_own" ON public.resumes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "resumes_insert_own" ON public.resumes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "resumes_update_own" ON public.resumes FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "resumes_delete_own" ON public.resumes FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "admin_all_resumes" ON public.resumes FOR ALL USING (is_admin());

-- =====================================================
-- jobs
-- =====================================================
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "jobs_select_own" ON public.jobs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "jobs_insert_own" ON public.jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "jobs_update_own" ON public.jobs FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "jobs_delete_own" ON public.jobs FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "admin_all_jobs" ON public.jobs FOR ALL USING (is_admin());

-- =====================================================
-- resume_analyses
-- =====================================================
ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "analyses_select_own" ON public.resume_analyses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "analyses_insert_own" ON public.resume_analyses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "analyses_delete_own" ON public.resume_analyses FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "admin_all_analyses" ON public.resume_analyses FOR ALL USING (is_admin());

-- =====================================================
-- job_applications
-- =====================================================
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "applications_select_own" ON public.job_applications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "applications_insert_own" ON public.job_applications FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "applications_update_own" ON public.job_applications FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "applications_delete_own" ON public.job_applications FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "admin_all_applications" ON public.job_applications FOR ALL USING (is_admin());

-- =====================================================
-- memberships
-- =====================================================
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "memberships_select_own" ON public.memberships FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "admin_all_memberships" ON public.memberships FOR ALL USING (is_admin());

-- =====================================================
-- usage_logs
-- =====================================================
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "usage_logs_select_own" ON public.usage_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "usage_logs_insert_own" ON public.usage_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admin_all_usage_logs" ON public.usage_logs FOR ALL USING (is_admin());
