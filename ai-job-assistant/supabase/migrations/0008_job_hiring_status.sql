-- 0008: Add hiring_status to jobs
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS hiring_status TEXT NOT NULL DEFAULT 'hiring'
  CHECK (hiring_status IN ('hiring', 'paused'));

CREATE INDEX IF NOT EXISTS idx_jobs_hiring_status ON public.jobs(organization_id, hiring_status);
