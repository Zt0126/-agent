// Database types mirroring Supabase schema
export interface Profile {
  id: string
  email: string
  display_name: string | null
  role: "user" | "admin"
  created_at: string
  updated_at: string
}

export type OrganizationRole = "platform_admin" | "org_admin" | "student"
export type OrganizationPlanTier = "trial" | "standard" | "enterprise"

export interface Organization {
  id: string
  name: string
  slug: string
  domain: string | null
  status: "active" | "suspended"
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface OrganizationMember {
  id: string
  organization_id: string
  user_id: string
  role: OrganizationRole
  display_name: string | null
  email: string | null
  status: "active" | "invited" | "disabled"
  created_at: string
  updated_at: string
}

export interface OrganizationPlan {
  id: string
  organization_id: string
  tier: OrganizationPlanTier
  seats_limit: number
  analyses_limit: number
  jobs_limit: number
  resumes_limit: number
  export_limit: number
  starts_at: string
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface OrganizationInvite {
  id: string
  organization_id: string
  email: string
  role: Exclude<OrganizationRole, "platform_admin">
  token: string
  invited_by: string | null
  accepted_at: string | null
  expires_at: string | null
  created_at: string
}

export interface Resume {
  id: string
  organization_id: string | null
  user_id: string
  file_name: string
  file_path: string | null
  file_size: number | null
  file_type: "pdf" | "docx" | null
  raw_text: string
  profile_data: Record<string, unknown> | null
  is_primary: boolean
  created_at: string
  updated_at: string
}

export interface Job {
  id: string
  organization_id: string | null
  user_id: string
  title: string
  company: string
  city: string
  salary: string
  education: string
  experience: string
  source: string
  source_url: string
  contact_phone: string
  raw_text: string
  description: string
  keywords: string[]
  match_score: number
  status: JobStatus
  is_favorite: boolean
  hiring_status: "hiring" | "paused"
  dedupe_key: string
  created_at: string
  updated_at: string
}

export type JobHiringStatus = "hiring" | "paused"

export type JobStatus = "not_applied" | "applied" | "interviewing" | "rejected" | "offered" | "archived"

export interface ResumeAnalysis {
  id: string
  organization_id: string | null
  user_id: string
  resume_id: string | null
  job_id: string | null
  resume_text: string
  job_text: string
  target_role: string
  result_json: AnalysisResult
  overall_score: number
  role_fit_score: number
  keyword_coverage_score: number
  skill_coverage_score: number
  project_quality_score: number
  expression_score: number
  outcome_score: number
  matched_keywords: string[]
  missing_keywords: string[]
  created_at: string
}

export interface AnalysisResult {
  profile?: {
    identity?: string
    targetRole?: string
    targetCity?: string
    expectedSalary?: string
  }
  overallScore: number
  roleFitScore: number
  keywordCoverageScore: number
  skillCoverageScore: number
  projectQualityScore: number
  expressionScore: number
  outcomeScore: number
  matchedKeywords: string[]
  missingKeywords: string[]
  suggestions: string[]
  interviewQuestions: string[]
  optimizedResume: string
  resumeText?: string
  jobText?: string
}

export interface JobApplication {
  id: string
  organization_id: string | null
  user_id: string
  job_id: string
  resume_id: string | null
  status: JobStatus
  applied_at: string | null
  notes: string
  created_at: string
  updated_at: string
}

export interface Membership {
  id: string
  user_id: string
  tier: "free" | "pro" | "enterprise"
  analyses_limit: number
  jobs_limit: number
  resumes_limit: number
  export_limit: number
  starts_at: string
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface UsageLog {
  id: string
  organization_id: string | null
  user_id: string
  action: "analyze" | "export" | "import_job"
  resource_id: string | null
  created_at: string
}

export interface AuditLog {
  id: string
  organization_id: string | null
  actor_id: string | null
  action: string
  target_type: string
  target_id: string | null
  metadata: Record<string, unknown>
  request_id: string
  created_at: string
}
