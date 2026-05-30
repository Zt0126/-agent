-- ============================================================
-- JobRadar AI — Multi-User SaaS Database Migration
-- Run this in Supabase SQL Editor (https://app.supabase.com)
-- ============================================================

-- 0. Helper: check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ============================================================
-- 1. PROFILES (auto-created on signup via trigger)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text,
  display_name text,
  role       text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles RLS
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = 'user'); -- prevent self-escalation to admin

CREATE POLICY "Admins can update any profile"
  ON public.profiles FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1)),
    'user'
  );
  RETURN NEW;
END;
$$;

-- Trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 2. RESUMES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.resumes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title         text,
  file_name     text,
  file_url      text,
  raw_text      text,
  optimized_json jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own resumes"
  ON public.resumes FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can insert own resumes"
  ON public.resumes FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own resumes"
  ON public.resumes FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own resumes"
  ON public.resumes FOR DELETE
  USING (user_id = auth.uid());

CREATE INDEX idx_resumes_user_id ON public.resumes(user_id);
CREATE INDEX idx_resumes_created_at ON public.resumes(created_at DESC);

-- ============================================================
-- 3. JOBS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.jobs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text,
  company     text,
  city        text,
  salary      text,
  degree      text,
  source      text,
  source_url  text,
  raw_text    text,
  keywords    jsonb,
  match_score real DEFAULT 0,
  status      text NOT NULL DEFAULT '未投递',
  favorite    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own jobs"
  ON public.jobs FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can insert own jobs"
  ON public.jobs FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own jobs"
  ON public.jobs FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own jobs"
  ON public.jobs FOR DELETE
  USING (user_id = auth.uid());

CREATE INDEX idx_jobs_user_id ON public.jobs(user_id);
CREATE INDEX idx_jobs_status ON public.jobs(user_id, status);
CREATE INDEX idx_jobs_created_at ON public.jobs(created_at DESC);

-- ============================================================
-- 4. ANALYSIS RECORDS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.analysis_records (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resume_id    uuid REFERENCES public.resumes(id) ON DELETE SET NULL,
  job_id       uuid REFERENCES public.jobs(id) ON DELETE SET NULL,
  target_role  text,
  overall_score real,
  result_json  jsonb,
  created_at   timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.analysis_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own analysis"
  ON public.analysis_records FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can insert own analysis"
  ON public.analysis_records FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own analysis"
  ON public.analysis_records FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own analysis"
  ON public.analysis_records FOR DELETE
  USING (user_id = auth.uid());

CREATE INDEX idx_analysis_user_id ON public.analysis_records(user_id);
CREATE INDEX idx_analysis_created_at ON public.analysis_records(created_at DESC);

-- ============================================================
-- 5. EXPORT RECORDS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.export_records (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  export_type text NOT NULL CHECK (export_type IN ('word', 'pdf', 'copy')),
  source_page text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.export_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own exports"
  ON public.export_records FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users can insert own exports"
  ON public.export_records FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE INDEX idx_exports_user_id ON public.export_records(user_id);
CREATE INDEX idx_exports_created_at ON public.export_records(created_at DESC);

-- ============================================================
-- 7. DELETE ACCOUNT (RPC function for user self-deletion)
-- ============================================================
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

-- ============================================================
-- 6. STORAGE BUCKET (run via Supabase Dashboard or SQL)
-- ============================================================
-- Create the 'resumes' bucket via Supabase Dashboard > Storage > New Bucket
-- Name: resumes
-- Public bucket: NO (private)
-- File size limit: 10 MB
-- Allowed MIME types: application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document, application/msword

-- Storage RLS policies (run after creating the bucket via Dashboard):
-- These need to be run in the SQL Editor after the bucket exists

-- Allow users to read their own files
-- CREATE POLICY "Users can read own files"
--   ON storage.objects FOR SELECT
--   USING (
--     bucket_id = 'resumes'
--     AND (auth.uid() = (storage.foldername(name))[1]::uuid OR public.is_admin())
--   );

-- Allow users to upload to their own folder
-- CREATE POLICY "Users can upload own files"
--   ON storage.objects FOR INSERT
--   WITH CHECK (
--     bucket_id = 'resumes'
--     AND auth.uid() = (storage.foldername(name))[1]::uuid
--   );

-- Allow users to delete their own files
-- CREATE POLICY "Users can delete own files"
--   ON storage.objects FOR DELETE
--   USING (
--     bucket_id = 'resumes'
--     AND auth.uid() = (storage.foldername(name))[1]::uuid
--   );
