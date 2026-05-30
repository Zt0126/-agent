-- 0007: organization tenancy, institution roles, quotas, and audit logs

CREATE TABLE IF NOT EXISTS public.organizations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  domain      TEXT,
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_by  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_organizations_updated ON public.organizations;
CREATE TRIGGER trg_organizations_updated
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

CREATE TABLE IF NOT EXISTS public.organization_members (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id          UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role             TEXT NOT NULL CHECK (role IN ('platform_admin', 'org_admin', 'student')),
  display_name     TEXT,
  email            TEXT,
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'disabled')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_org_members_user ON public.organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_org_role ON public.organization_members(organization_id, role);

DROP TRIGGER IF EXISTS trg_org_members_updated ON public.organization_members;
CREATE TRIGGER trg_org_members_updated
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

CREATE TABLE IF NOT EXISTS public.organization_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID UNIQUE NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  tier            TEXT NOT NULL DEFAULT 'trial' CHECK (tier IN ('trial', 'standard', 'enterprise')),
  seats_limit     INTEGER NOT NULL DEFAULT 200,
  analyses_limit  INTEGER NOT NULL DEFAULT 1000,
  jobs_limit      INTEGER NOT NULL DEFAULT 5000,
  resumes_limit   INTEGER NOT NULL DEFAULT 1000,
  export_limit    INTEGER NOT NULL DEFAULT 500,
  starts_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_org_plans_updated ON public.organization_plans;
CREATE TRIGGER trg_org_plans_updated
  BEFORE UPDATE ON public.organization_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

CREATE TABLE IF NOT EXISTS public.organization_invites (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email           TEXT NOT NULL,
  role            TEXT NOT NULL CHECK (role IN ('org_admin', 'student')),
  token           TEXT NOT NULL UNIQUE,
  invited_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_at     TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_invites_email ON public.organization_invites(lower(email));

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  actor_id        UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action          TEXT NOT NULL,
  target_type     TEXT NOT NULL,
  target_id       UUID,
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  request_id      TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_org_created ON public.audit_logs(organization_id, created_at DESC);

ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.resumes ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.resume_analyses ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.job_applications ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.usage_logs ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_jobs_org ON public.jobs(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resumes_org ON public.resumes(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analyses_org ON public.resume_analyses(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_logs_org_action ON public.usage_logs(organization_id, action, created_at DESC);

CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_org_member(org_id UUID)
RETURNS BOOLEAN AS $$
  SELECT is_platform_admin() OR EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_id = org_id
      AND user_id = auth.uid()
      AND status = 'active'
  )
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_org_admin(org_id UUID)
RETURNS BOOLEAN AS $$
  SELECT is_platform_admin() OR EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_id = org_id
      AND user_id = auth.uid()
      AND status = 'active'
      AND role IN ('org_admin')
  )
$$ LANGUAGE sql STABLE SECURITY DEFINER;

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orgs_select_member" ON public.organizations;
CREATE POLICY "orgs_select_member" ON public.organizations FOR SELECT USING (is_platform_admin() OR is_org_member(id));
DROP POLICY IF EXISTS "orgs_insert_authenticated" ON public.organizations;
CREATE POLICY "orgs_insert_authenticated" ON public.organizations FOR INSERT WITH CHECK (auth.uid() = created_by OR is_platform_admin());
DROP POLICY IF EXISTS "orgs_update_admin" ON public.organizations;
CREATE POLICY "orgs_update_admin" ON public.organizations FOR UPDATE USING (is_platform_admin() OR is_org_admin(id)) WITH CHECK (is_platform_admin() OR is_org_admin(id));

DROP POLICY IF EXISTS "org_members_select_member" ON public.organization_members;
CREATE POLICY "org_members_select_member" ON public.organization_members FOR SELECT USING (is_platform_admin() OR is_org_member(organization_id));
DROP POLICY IF EXISTS "org_members_insert_admin" ON public.organization_members;
CREATE POLICY "org_members_insert_admin" ON public.organization_members FOR INSERT WITH CHECK (is_platform_admin() OR is_org_admin(organization_id) OR user_id = auth.uid());
DROP POLICY IF EXISTS "org_members_update_admin" ON public.organization_members;
CREATE POLICY "org_members_update_admin" ON public.organization_members FOR UPDATE USING (is_platform_admin() OR is_org_admin(organization_id)) WITH CHECK (is_platform_admin() OR is_org_admin(organization_id));

DROP POLICY IF EXISTS "org_plans_select_member" ON public.organization_plans;
CREATE POLICY "org_plans_select_member" ON public.organization_plans FOR SELECT USING (is_platform_admin() OR is_org_member(organization_id));
DROP POLICY IF EXISTS "org_plans_admin_all" ON public.organization_plans;
CREATE POLICY "org_plans_admin_all" ON public.organization_plans FOR ALL USING (is_platform_admin() OR is_org_admin(organization_id)) WITH CHECK (is_platform_admin() OR is_org_admin(organization_id));

DROP POLICY IF EXISTS "org_invites_admin_all" ON public.organization_invites;
CREATE POLICY "org_invites_admin_all" ON public.organization_invites FOR ALL USING (is_platform_admin() OR is_org_admin(organization_id)) WITH CHECK (is_platform_admin() OR is_org_admin(organization_id));

DROP POLICY IF EXISTS "audit_logs_select_admin" ON public.audit_logs;
CREATE POLICY "audit_logs_select_admin" ON public.audit_logs FOR SELECT USING (is_platform_admin() OR organization_id IS NULL OR is_org_admin(organization_id));
DROP POLICY IF EXISTS "audit_logs_insert_member" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_member" ON public.audit_logs FOR INSERT WITH CHECK (is_platform_admin() OR organization_id IS NULL OR is_org_member(organization_id));

DROP POLICY IF EXISTS "jobs_select_own" ON public.jobs;
DROP POLICY IF EXISTS "jobs_select_org" ON public.jobs;
CREATE POLICY "jobs_select_org" ON public.jobs FOR SELECT USING (
  is_platform_admin()
  OR (organization_id IS NOT NULL AND is_org_admin(organization_id))
  OR auth.uid() = user_id
);
DROP POLICY IF EXISTS "jobs_insert_own" ON public.jobs;
DROP POLICY IF EXISTS "jobs_insert_org" ON public.jobs;
CREATE POLICY "jobs_insert_org" ON public.jobs FOR INSERT WITH CHECK (auth.uid() = user_id AND organization_id IS NOT NULL AND (is_platform_admin() OR is_org_member(organization_id)));
DROP POLICY IF EXISTS "jobs_update_own" ON public.jobs;
DROP POLICY IF EXISTS "jobs_update_org" ON public.jobs;
CREATE POLICY "jobs_update_org" ON public.jobs FOR UPDATE USING (
  is_platform_admin()
  OR (organization_id IS NOT NULL AND is_org_admin(organization_id))
  OR auth.uid() = user_id
) WITH CHECK (
  organization_id IS NOT NULL
  AND (
    is_platform_admin()
    OR (organization_id IS NOT NULL AND is_org_admin(organization_id))
    OR auth.uid() = user_id
  )
);
DROP POLICY IF EXISTS "jobs_delete_own" ON public.jobs;
DROP POLICY IF EXISTS "jobs_delete_org" ON public.jobs;
CREATE POLICY "jobs_delete_org" ON public.jobs FOR DELETE USING (
  is_platform_admin()
  OR (organization_id IS NOT NULL AND is_org_admin(organization_id))
  OR auth.uid() = user_id
);

DROP POLICY IF EXISTS "resumes_select_own" ON public.resumes;
DROP POLICY IF EXISTS "resumes_select_org" ON public.resumes;
CREATE POLICY "resumes_select_org" ON public.resumes FOR SELECT USING (is_platform_admin() OR (auth.uid() = user_id) OR (organization_id IS NOT NULL AND is_org_admin(organization_id)));
DROP POLICY IF EXISTS "resumes_insert_own" ON public.resumes;
DROP POLICY IF EXISTS "resumes_insert_org" ON public.resumes;
CREATE POLICY "resumes_insert_org" ON public.resumes FOR INSERT WITH CHECK (auth.uid() = user_id AND organization_id IS NOT NULL AND (is_platform_admin() OR is_org_member(organization_id)));
DROP POLICY IF EXISTS "resumes_update_own" ON public.resumes;
DROP POLICY IF EXISTS "resumes_update_org" ON public.resumes;
CREATE POLICY "resumes_update_org" ON public.resumes FOR UPDATE USING (is_platform_admin() OR (auth.uid() = user_id) OR (organization_id IS NOT NULL AND is_org_admin(organization_id))) WITH CHECK (organization_id IS NOT NULL AND (is_platform_admin() OR is_org_member(organization_id)));
DROP POLICY IF EXISTS "resumes_delete_own" ON public.resumes;
DROP POLICY IF EXISTS "resumes_delete_org" ON public.resumes;
CREATE POLICY "resumes_delete_org" ON public.resumes FOR DELETE USING (is_platform_admin() OR (auth.uid() = user_id) OR (organization_id IS NOT NULL AND is_org_admin(organization_id)));

DROP POLICY IF EXISTS "analyses_select_own" ON public.resume_analyses;
DROP POLICY IF EXISTS "analyses_select_org" ON public.resume_analyses;
CREATE POLICY "analyses_select_org" ON public.resume_analyses FOR SELECT USING (is_platform_admin() OR (auth.uid() = user_id) OR (organization_id IS NOT NULL AND is_org_admin(organization_id)));
DROP POLICY IF EXISTS "analyses_insert_own" ON public.resume_analyses;
DROP POLICY IF EXISTS "analyses_insert_org" ON public.resume_analyses;
CREATE POLICY "analyses_insert_org" ON public.resume_analyses FOR INSERT WITH CHECK (auth.uid() = user_id AND organization_id IS NOT NULL AND (is_platform_admin() OR is_org_member(organization_id)));
DROP POLICY IF EXISTS "analyses_delete_own" ON public.resume_analyses;
DROP POLICY IF EXISTS "analyses_delete_org" ON public.resume_analyses;
CREATE POLICY "analyses_delete_org" ON public.resume_analyses FOR DELETE USING (is_platform_admin() OR (auth.uid() = user_id) OR (organization_id IS NOT NULL AND is_org_admin(organization_id)));

DROP POLICY IF EXISTS "usage_logs_select_own" ON public.usage_logs;
DROP POLICY IF EXISTS "usage_logs_select_org" ON public.usage_logs;
CREATE POLICY "usage_logs_select_org" ON public.usage_logs FOR SELECT USING (is_platform_admin() OR (auth.uid() = user_id) OR (organization_id IS NOT NULL AND is_org_admin(organization_id)));
DROP POLICY IF EXISTS "usage_logs_insert_own" ON public.usage_logs;
DROP POLICY IF EXISTS "usage_logs_insert_org" ON public.usage_logs;
CREATE POLICY "usage_logs_insert_org" ON public.usage_logs FOR INSERT WITH CHECK (auth.uid() = user_id AND organization_id IS NOT NULL AND (is_platform_admin() OR is_org_member(organization_id)));

DROP POLICY IF EXISTS "applications_select_own" ON public.job_applications;
DROP POLICY IF EXISTS "applications_select_org" ON public.job_applications;
CREATE POLICY "applications_select_org" ON public.job_applications FOR SELECT USING (
  is_platform_admin()
  OR (organization_id IS NOT NULL AND is_org_admin(organization_id))
  OR auth.uid() = user_id
);
DROP POLICY IF EXISTS "applications_insert_own" ON public.job_applications;
DROP POLICY IF EXISTS "applications_insert_org" ON public.job_applications;
CREATE POLICY "applications_insert_org" ON public.job_applications FOR INSERT WITH CHECK (
  auth.uid() = user_id
  AND organization_id IS NOT NULL
  AND (is_platform_admin() OR is_org_member(organization_id))
);
DROP POLICY IF EXISTS "applications_update_own" ON public.job_applications;
DROP POLICY IF EXISTS "applications_update_org" ON public.job_applications;
CREATE POLICY "applications_update_org" ON public.job_applications FOR UPDATE USING (
  is_platform_admin()
  OR (organization_id IS NOT NULL AND is_org_admin(organization_id))
  OR auth.uid() = user_id
) WITH CHECK (
  organization_id IS NOT NULL
  AND (
    is_platform_admin()
    OR (organization_id IS NOT NULL AND is_org_admin(organization_id))
    OR auth.uid() = user_id
  )
);
DROP POLICY IF EXISTS "applications_delete_own" ON public.job_applications;
DROP POLICY IF EXISTS "applications_delete_org" ON public.job_applications;
CREATE POLICY "applications_delete_org" ON public.job_applications FOR DELETE USING (
  is_platform_admin()
  OR (organization_id IS NOT NULL AND is_org_admin(organization_id))
  OR auth.uid() = user_id
);
