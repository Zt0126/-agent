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
