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
