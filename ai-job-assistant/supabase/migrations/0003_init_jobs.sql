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
