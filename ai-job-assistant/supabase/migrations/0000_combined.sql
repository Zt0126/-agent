-- =====================================================
-- JobRadar AI — Combined Migration (0001-0006)
-- 在 Supabase SQL Editor 中一次性执行
-- =====================================================

-- 0001: profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT,
  display_name  TEXT,
  avatar_url    TEXT,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    'user'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

-- 0002: resumes
CREATE TABLE IF NOT EXISTS public.resumes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_name       TEXT,
  file_path       TEXT,
  file_size       INTEGER,
  file_type       TEXT CHECK (file_type IN ('docx', 'pdf', 'text')),
  raw_text        TEXT NOT NULL DEFAULT '',
  profile_data    JSONB DEFAULT '{}'::jsonb,
  is_primary      BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON public.resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_resumes_user_primary ON public.resumes(user_id) WHERE is_primary = true;

DROP TRIGGER IF EXISTS trg_resumes_updated ON public.resumes;
CREATE TRIGGER trg_resumes_updated
  BEFORE UPDATE ON public.resumes
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

-- 0003: jobs
CREATE TABLE IF NOT EXISTS public.jobs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  company         TEXT NOT NULL,
  city            TEXT DEFAULT '',
  salary          TEXT DEFAULT '',
  education       TEXT DEFAULT '',
  experience      TEXT DEFAULT '',
  source          TEXT DEFAULT 'manual',
  source_url      TEXT DEFAULT '',
  raw_text        TEXT DEFAULT '',
  description     TEXT DEFAULT '',
  keywords        TEXT[] DEFAULT '{}',
  match_score     INTEGER DEFAULT 0 CHECK (match_score >= 0 AND match_score <= 100),
  status          TEXT NOT NULL DEFAULT 'not_applied'
                  CHECK (status IN ('not_applied','applied','interviewing','rejected','offered','archived')),
  is_favorite     BOOLEAN NOT NULL DEFAULT false,
  dedupe_key      TEXT GENERATED ALWAYS AS (
                    lower(trim(COALESCE(company,''))) || '|' ||
                    lower(trim(COALESCE(title,'')))   || '|' ||
                    lower(trim(COALESCE(city,'')))
                  ) STORED,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON public.jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_dedupe ON public.jobs(user_id, dedupe_key);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON public.jobs(user_id, status);
CREATE INDEX IF NOT EXISTS idx_jobs_keywords ON public.jobs USING GIN(keywords);
CREATE INDEX IF NOT EXISTS idx_jobs_search ON public.jobs USING GIN(
  to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(company,'') || ' ' || coalesce(raw_text,''))
);
CREATE INDEX IF NOT EXISTS idx_jobs_created ON public.jobs(user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_jobs_updated ON public.jobs;
CREATE TRIGGER trg_jobs_updated
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

-- 0004: resume_analyses + job_applications
CREATE TABLE IF NOT EXISTS public.resume_analyses (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id               UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  job_id                  UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  resume_text             TEXT NOT NULL DEFAULT '',
  job_text                TEXT NOT NULL DEFAULT '',
  target_role             TEXT DEFAULT '',
  result_json             JSONB NOT NULL DEFAULT '{}'::jsonb,
  overall_score           INTEGER DEFAULT 0,
  role_fit_score          INTEGER DEFAULT 0,
  keyword_coverage_score  INTEGER DEFAULT 0,
  skill_coverage_score    INTEGER DEFAULT 0,
  project_quality_score   INTEGER DEFAULT 0,
  expression_score        INTEGER DEFAULT 0,
  outcome_score           INTEGER DEFAULT 0,
  matched_keywords        TEXT[] DEFAULT '{}',
  missing_keywords        TEXT[] DEFAULT '{}',
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analyses_user_id ON public.resume_analyses(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analyses_score ON public.resume_analyses(user_id, overall_score DESC);

CREATE TABLE IF NOT EXISTS public.job_applications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id          UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  resume_id       UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  status          TEXT NOT NULL DEFAULT 'not_applied'
                  CHECK (status IN ('not_applied','applied','interviewing','rejected','offered','archived')),
  applied_at      TIMESTAMPTZ,
  notes           TEXT DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_applications_user_job ON public.job_applications(user_id, job_id);

DROP TRIGGER IF EXISTS trg_applications_updated ON public.job_applications;
CREATE TRIGGER trg_applications_updated
  BEFORE UPDATE ON public.job_applications
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

-- 0005: memberships + usage_logs
CREATE TABLE IF NOT EXISTS public.memberships (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  tier            TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'enterprise')),
  analyses_limit  INTEGER NOT NULL DEFAULT 10,
  jobs_limit      INTEGER NOT NULL DEFAULT 100,
  resumes_limit   INTEGER NOT NULL DEFAULT 3,
  export_limit    INTEGER NOT NULL DEFAULT 5,
  starts_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.handle_new_profile()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.memberships (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_profile_created ON public.profiles;
CREATE TRIGGER on_profile_created
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_profile();

CREATE TABLE IF NOT EXISTS public.usage_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action          TEXT NOT NULL CHECK (action IN ('analyze', 'export', 'import_job')),
  resource_id     UUID,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_usage_logs_user_action ON public.usage_logs(user_id, action, created_at DESC);

-- =====================================================
-- 0006: RLS Policies
-- =====================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles_select_any" ON public.profiles;
CREATE POLICY "profiles_select_any" ON public.profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));
DROP POLICY IF EXISTS "admin_all_profiles" ON public.profiles;
CREATE POLICY "admin_all_profiles" ON public.profiles FOR ALL USING (is_admin());

-- resumes
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "resumes_select_own" ON public.resumes;
CREATE POLICY "resumes_select_own" ON public.resumes FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "resumes_insert_own" ON public.resumes;
CREATE POLICY "resumes_insert_own" ON public.resumes FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "resumes_update_own" ON public.resumes;
CREATE POLICY "resumes_update_own" ON public.resumes FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "resumes_delete_own" ON public.resumes;
CREATE POLICY "resumes_delete_own" ON public.resumes FOR DELETE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "admin_all_resumes" ON public.resumes;
CREATE POLICY "admin_all_resumes" ON public.resumes FOR ALL USING (is_admin());

-- jobs
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "jobs_select_own" ON public.jobs;
CREATE POLICY "jobs_select_own" ON public.jobs FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "jobs_insert_own" ON public.jobs;
CREATE POLICY "jobs_insert_own" ON public.jobs FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "jobs_update_own" ON public.jobs;
CREATE POLICY "jobs_update_own" ON public.jobs FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "jobs_delete_own" ON public.jobs;
CREATE POLICY "jobs_delete_own" ON public.jobs FOR DELETE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "admin_all_jobs" ON public.jobs;
CREATE POLICY "admin_all_jobs" ON public.jobs FOR ALL USING (is_admin());

-- resume_analyses
ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "analyses_select_own" ON public.resume_analyses;
CREATE POLICY "analyses_select_own" ON public.resume_analyses FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "analyses_insert_own" ON public.resume_analyses;
CREATE POLICY "analyses_insert_own" ON public.resume_analyses FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "analyses_delete_own" ON public.resume_analyses;
CREATE POLICY "analyses_delete_own" ON public.resume_analyses FOR DELETE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "admin_all_analyses" ON public.resume_analyses;
CREATE POLICY "admin_all_analyses" ON public.resume_analyses FOR ALL USING (is_admin());

-- job_applications
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "applications_select_own" ON public.job_applications;
CREATE POLICY "applications_select_own" ON public.job_applications FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "applications_insert_own" ON public.job_applications;
CREATE POLICY "applications_insert_own" ON public.job_applications FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "applications_update_own" ON public.job_applications;
CREATE POLICY "applications_update_own" ON public.job_applications FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "applications_delete_own" ON public.job_applications;
CREATE POLICY "applications_delete_own" ON public.job_applications FOR DELETE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "admin_all_applications" ON public.job_applications;
CREATE POLICY "admin_all_applications" ON public.job_applications FOR ALL USING (is_admin());

-- memberships
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "memberships_select_own" ON public.memberships;
CREATE POLICY "memberships_select_own" ON public.memberships FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "admin_all_memberships" ON public.memberships;
CREATE POLICY "admin_all_memberships" ON public.memberships FOR ALL USING (is_admin());

-- usage_logs
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "usage_logs_select_own" ON public.usage_logs;
CREATE POLICY "usage_logs_select_own" ON public.usage_logs FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "usage_logs_insert_own" ON public.usage_logs;
CREATE POLICY "usage_logs_insert_own" ON public.usage_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "admin_all_usage_logs" ON public.usage_logs;
CREATE POLICY "admin_all_usage_logs" ON public.usage_logs FOR ALL USING (is_admin());
