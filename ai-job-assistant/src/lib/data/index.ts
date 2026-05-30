import { revalidatePath } from "next/cache"
import type {
  AnalysisResult,
  Job,
  JobApplication,
  JobStatus,
  Organization,
  OrganizationMember,
  OrganizationPlan,
  OrganizationRole,
  Profile,
  Resume,
  ResumeAnalysis,
  UsageLog,
} from "@/types"
import { createServerSupabase } from "@/lib/supabase/server"
import { analyzeResume, computeJobMatchScore, type AnalyzeInput } from "@/lib/services/ai"
import { getDataMode, getDefaultOrganizationPlan, getLegacyApiUrl, hasSupabaseConfig } from "./mode"
import {
  demoAnalyses,
  demoJobs,
  demoOrganization,
  demoOrganizationMembers,
  demoOrganizationPlan,
  demoProfile,
  demoResumes,
  demoUsageLogs,
  demoUser,
} from "./demo"

type LegacyJob = {
  id: string
  title: string
  company: string
  city?: string
  salary?: string
  education?: string
  experience?: string
  source?: string
  sourceUrl?: string
  rawText?: string
  keywords?: string[]
  matchScore?: number
  status?: JobStatus
  favorite?: number
  createdAt?: string
  updatedAt?: string
}

type TenantContext = {
  user: { id: string; email: string } | null
  organization: Organization | null
  membership: OrganizationMember | null
  plan: OrganizationPlan | null
  role: OrganizationRole | null
}

export type ImportJobInput = {
  title: string
  company: string
  city?: string
  salary?: string
  education?: string
  experience?: string
  source?: string
  source_url?: string
  contact_phone?: string
  raw_text?: string
  rawText?: string
  description?: string
  keywords?: string[]
}

export type CreateResumeInput = {
  file_name: string
  file_path?: string | null
  file_size?: number | null
  file_type?: "pdf" | "docx" | "text" | null
  raw_text: string
  profile_data?: Record<string, unknown> | null
  is_primary?: boolean
}

function createRequestId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "")
    || `org-${Date.now()}`
}

function normalizeLegacyJob(job: LegacyJob): Job {
  return {
    id: job.id,
    organization_id: demoOrganization.id,
    user_id: demoUser.id,
    title: job.title,
    company: job.company,
    city: job.city || "",
    salary: job.salary || "",
    education: job.education || "",
    experience: job.experience || "",
    source: job.source || "legacy",
    source_url: job.sourceUrl || "",
    contact_phone: "",
    raw_text: job.rawText || "",
    description: job.rawText || "",
    keywords: job.keywords || [],
    match_score: job.matchScore || 0,
    status: job.status || "not_applied",
    is_favorite: Boolean(job.favorite),
    hiring_status: "hiring",
    dedupe_key: `${job.company}|${job.title}|${job.city || ""}`.toLowerCase(),
    created_at: job.createdAt || new Date().toISOString(),
    updated_at: job.updatedAt || new Date().toISOString(),
  }
}

async function getSupabaseUser() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  return user ? { id: user.id, email: user.email || "" } : null
}

async function getTenantContext(): Promise<TenantContext> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) {
    return {
      user: demoUser,
      organization: demoOrganization,
      membership: demoOrganizationMembers[0],
      plan: demoOrganizationPlan,
      role: "org_admin",
    }
  }

  const user = await getSupabaseUser()
  if (!user) return { user: null, organization: null, membership: null, plan: null, role: null }

  const supabase = await createServerSupabase()
  const { data: profile } = await supabase.from("profiles").select("role,email,display_name").eq("id", user.id).single()
  const { data: membership } = await supabase
    .from("organization_members")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!membership) {
    return {
      user,
      organization: null,
      membership: null,
      plan: null,
      role: profile?.role === "admin" ? "platform_admin" : null,
    }
  }

  const [{ data: organization }, { data: plan }] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", membership.organization_id).single(),
    supabase.from("organization_plans").select("*").eq("organization_id", membership.organization_id).maybeSingle(),
  ])

  return {
    user,
    organization: organization as Organization,
    membership: membership as OrganizationMember,
    plan: plan as OrganizationPlan | null,
    role: profile?.role === "admin" ? "platform_admin" : (membership.role as OrganizationRole),
  }
}

function ensureTenant(ctx: TenantContext) {
  if (!ctx.user) throw new Error("请先登录")
  if (!ctx.organization || !ctx.membership) throw new Error("请先创建或加入机构")
  return { user: ctx.user, organization: ctx.organization, membership: ctx.membership }
}

function canManageOwnedResource(ctx: ReturnType<typeof ensureTenant>, ownerId: string | null | undefined) {
  return ctx.membership.role === "org_admin" || ctx.membership.role === "platform_admin" || ctx.user.id === ownerId
}

async function writeAudit(action: string, targetType: string, targetId: string | null, metadata: Record<string, unknown> = {}) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  const ctx = await getTenantContext()
  const supabase = await createServerSupabase()
  await supabase.from("audit_logs").insert({
    organization_id: ctx.organization?.id || null,
    actor_id: ctx.user?.id || null,
    action,
    target_type: targetType,
    target_id: targetId,
    metadata,
    request_id: createRequestId(),
  })
}

async function logUsage(action: UsageLog["action"], resourceId: string | null) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  await supabase.from("usage_logs").insert({
    organization_id: ctx.organization.id,
    user_id: ctx.user.id,
    action,
    resource_id: resourceId,
  })
}

export async function getCurrentUser() {
  return (await getTenantContext()).user
}

export async function getCurrentTenant() {
  return getTenantContext()
}

export async function listOrganizations(): Promise<Organization[]> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return [demoOrganization]
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.from("organizations").select("*").order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data as Organization[]
}

export async function createOrganization(input: { name: string; domain?: string }) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) {
    await writeAudit("organization.demo_create", "organization", demoOrganization.id, input)
    return demoOrganization
  }
  const user = await getSupabaseUser()
  if (!user) throw new Error("请先登录")

  const supabase = await createServerSupabase()
  const { data: organization, error } = await supabase
    .from("organizations")
    .insert({
      name: input.name,
      slug: slugify(input.name),
      domain: input.domain || null,
      created_by: user.id,
    })
    .select()
    .single()
  if (error) throw new Error(error.message)

  const org = organization as Organization
  const defaultPlan = getDefaultOrganizationPlan()
  const limits = {
    trial: { seats_limit: 200, analyses_limit: 1000, jobs_limit: 5000, resumes_limit: 1000, export_limit: 500 },
    standard: { seats_limit: 1000, analyses_limit: 10000, jobs_limit: 50000, resumes_limit: 5000, export_limit: 3000 },
    enterprise: { seats_limit: 10000, analyses_limit: 100000, jobs_limit: 200000, resumes_limit: 50000, export_limit: 20000 },
  }[defaultPlan]

  const [{ error: memberError }, { error: planError }] = await Promise.all([
    supabase.from("organization_members").insert({
      organization_id: org.id,
      user_id: user.id,
      role: "org_admin",
      email: user.email,
      status: "active",
    }),
    supabase.from("organization_plans").insert({
      organization_id: org.id,
      tier: defaultPlan,
      ...limits,
    }),
  ])
  if (memberError) throw new Error(memberError.message)
  if (planError) throw new Error(planError.message)

  await writeAudit("organization.created", "organization", org.id, { tier: defaultPlan })
  revalidatePath("/onboarding")
  revalidatePath("/admin")
  return org
}

export async function inviteMember(input: { email: string; role: Exclude<OrganizationRole, "platform_admin"> }) {
  const ctx = ensureTenant(await getTenantContext())
  if (ctx.membership.role !== "org_admin") throw new Error("只有机构管理员可以邀请成员")
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return { token: "demo-invite-token" }

  const supabase = await createServerSupabase()
  const token = createRequestId()
  const { error } = await supabase.from("organization_invites").insert({
    organization_id: ctx.organization.id,
    email: input.email.toLowerCase(),
    role: input.role,
    token,
    invited_by: ctx.user.id,
    expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString(),
  })
  if (error) throw new Error(error.message)
  await writeAudit("member.invited", "organization_invite", null, { email: input.email, role: input.role })
  revalidatePath("/admin/students")
  return { token }
}

export async function acceptInvite(token: string) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return demoOrganization
  const user = await getSupabaseUser()
  if (!user) throw new Error("请先登录")
  const supabase = await createServerSupabase()
  const { data: invite, error } = await supabase.from("organization_invites").select("*").eq("token", token).is("accepted_at", null).single()
  if (error || !invite) throw new Error("邀请不存在或已失效")

  const { error: memberError } = await supabase.from("organization_members").upsert({
    organization_id: invite.organization_id,
    user_id: user.id,
    role: invite.role,
    email: user.email,
    status: "active",
  })
  if (memberError) throw new Error(memberError.message)
  await supabase.from("organization_invites").update({ accepted_at: new Date().toISOString() }).eq("id", invite.id)
  await writeAudit("member.accepted_invite", "organization_invite", invite.id, { email: user.email })
  revalidatePath("/dashboard")
  return invite.organization_id
}

export async function listJobs(filters?: { city?: string; hiringStatus?: string; keyword?: string }): Promise<Job[]> {
  const mode = getDataMode()
  if (mode === "legacy") {
    const response = await fetch(`${getLegacyApiUrl()}/api/jobs`, { cache: "no-store" })
    if (!response.ok) return demoJobs
    const payload = await response.json()
    return (payload.data || []).map(normalizeLegacyJob)
  }
  if (mode !== "supabase" || !hasSupabaseConfig()) return applyJobFilters(demoJobs, filters)

  const ctx = await getTenantContext()
  if (!ctx.user) return applyJobFilters(demoJobs, filters)
  const supabase = await createServerSupabase()
  let query = supabase.from("jobs").select("*")
  if (ctx.role !== "platform_admin") {
    if (!ctx.organization) return applyJobFilters(demoJobs, filters)
    query = query.eq("organization_id", ctx.organization.id)
  }
  if (ctx.role === "student") query = query.eq("user_id", ctx.user.id)
  if (filters?.city) query = query.eq("city", filters.city)
  if (filters?.hiringStatus) query = query.eq("hiring_status", filters.hiringStatus)
  if (filters?.keyword) query = query.or(`title.ilike.%${filters.keyword}%,company.ilike.%${filters.keyword}%`)
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  const jobs = data as Job[]
  return jobs.length > 0 ? jobs : applyJobFilters(demoJobs, filters)
}

export async function listFavoriteJobs(): Promise<Job[]> {
  const jobs = await listJobs()
  return jobs.filter((job) => job.is_favorite)
}

export async function batchComputeMatchScores(resumeText: string): Promise<Record<string, number>> {
  if (!resumeText.trim()) return {}
  const jobs = await listJobs()
  const scores: Record<string, number> = {}

  if (getDataMode() === "supabase" && hasSupabaseConfig()) {
    const ctx = ensureTenant(await getTenantContext())
    const supabase = await createServerSupabase()
    for (const job of jobs) {
      const jobText = job.description || job.raw_text || ""
      const score = computeJobMatchScore(resumeText, jobText, job.title)
      scores[job.id] = score
      await supabase.from("jobs").update({ match_score: score }).eq("id", job.id).eq("organization_id", ctx.organization.id)
    }
  } else {
    for (const job of jobs) {
      const jobText = job.description || job.raw_text || ""
      scores[job.id] = computeJobMatchScore(resumeText, jobText, job.title)
    }
  }
  revalidatePath("/positions")
  revalidatePath("/favorites")
  return scores
}

function applyJobFilters(jobs: Job[], filters?: { city?: string; hiringStatus?: string; keyword?: string }): Job[] {
  let result = jobs
  if (filters?.city) result = result.filter((job) => job.city === filters.city)
  if (filters?.hiringStatus) result = result.filter((job) => job.hiring_status === filters.hiringStatus)
  if (filters?.keyword) {
    const kw = filters.keyword.toLowerCase()
    result = result.filter((job) => `${job.title} ${job.company} ${job.raw_text}`.toLowerCase().includes(kw))
  }
  return result
}

export async function importJobs(inputJobs: ImportJobInput[]): Promise<Job[]> {
  if (!inputJobs.length) return []
  const mode = getDataMode()
  if (mode !== "supabase" || !hasSupabaseConfig()) {
    return inputJobs.map((job, index) => ({
      id: `demo-import-${Date.now()}-${index}`,
      organization_id: demoOrganization.id,
      user_id: demoUser.id,
      title: job.title,
      company: job.company,
      city: job.city || "",
      salary: job.salary || "",
      education: job.education || "",
      experience: job.experience || "",
      source: job.source || "manual",
      source_url: job.source_url || "",
      contact_phone: job.contact_phone || "",
      raw_text: job.raw_text || job.rawText || job.description || "",
      description: job.description || job.raw_text || job.rawText || "",
      keywords: job.keywords || [],
      match_score: 0,
      status: "not_applied",
      is_favorite: false,
      hiring_status: "hiring",
      dedupe_key: `${job.company}|${job.title}|${job.city || ""}`.toLowerCase(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }))
  }

  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  const rows = inputJobs.map((job) => ({
    organization_id: ctx.organization.id,
    user_id: ctx.user.id,
    title: job.title,
    company: job.company,
    city: job.city || "",
    salary: job.salary || "",
    education: job.education || "",
    experience: job.experience || "",
    source: job.source || "manual",
    source_url: job.source_url || "",
    contact_phone: job.contact_phone || "",
    raw_text: job.raw_text || job.rawText || job.description || "",
    description: job.description || job.raw_text || job.rawText || "",
    keywords: job.keywords || [],
    status: "not_applied",
    hiring_status: "hiring",
  }))
  const { data, error } = await supabase.from("jobs").insert(rows).select()
  if (error) throw new Error(error.message)
  await Promise.all([
    logUsage("import_job", data?.[0]?.id || null),
    writeAudit("jobs.imported", "jobs", data?.[0]?.id || null, { count: rows.length }),
  ])
  revalidatePath("/positions")
  revalidatePath("/dashboard")
  return data as Job[]
}

export async function updateJobStatus(jobId: string, status: JobStatus) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  const { data: job, error: lookupError } = await supabase
    .from("jobs")
    .select("user_id")
    .eq("id", jobId)
    .eq("organization_id", ctx.organization.id)
    .single()
  if (lookupError) throw new Error(lookupError.message)
  if (!canManageOwnedResource(ctx, job?.user_id)) throw new Error("没有权限更新该岗位")
  const { error } = await supabase.from("jobs").update({ status }).eq("id", jobId).eq("organization_id", ctx.organization.id)
  if (error) throw new Error(error.message)
  await writeAudit("job.status_updated", "job", jobId, { status })
  revalidatePath("/positions")
  revalidatePath("/board")
  revalidatePath("/favorites")
}

export async function upsertJobApplication(jobId: string, status: JobStatus, resumeId?: string | null) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  const payload: Record<string, unknown> = {
    organization_id: ctx.organization.id,
    user_id: ctx.user.id,
    job_id: jobId,
    status,
  }
  if (resumeId) payload.resume_id = resumeId
  if (["applied", "interviewing", "rejected", "offered"].includes(status)) {
    payload.applied_at = new Date().toISOString()
  }
  const { error } = await supabase
    .from("job_applications")
    .upsert(payload, { onConflict: "user_id,job_id" })
  if (error) throw new Error(error.message)
  await writeAudit("application.upserted", "job_application", jobId, { status, resumeId: resumeId || null })
  revalidatePath("/board")
}

export async function listJobApplications(): Promise<JobApplication[]> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return []
  const ctx = await getTenantContext()
  if (!ctx.user) return []
  const supabase = await createServerSupabase()
  let query = supabase.from("job_applications").select("*")
  if (ctx.role !== "platform_admin") {
    if (!ctx.organization) return []
    query = query.eq("organization_id", ctx.organization.id)
  }
  if (ctx.role === "student") query = query.eq("user_id", ctx.user.id)
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data as JobApplication[]
}

export async function updateJobFavorite(jobId: string, isFavorite: boolean) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  const { data: job, error: lookupError } = await supabase
    .from("jobs")
    .select("user_id")
    .eq("id", jobId)
    .eq("organization_id", ctx.organization.id)
    .single()
  if (lookupError) throw new Error(lookupError.message)
  if (!canManageOwnedResource(ctx, job?.user_id)) throw new Error("没有权限收藏该岗位")
  const { error } = await supabase.from("jobs").update({ is_favorite: isFavorite }).eq("id", jobId).eq("organization_id", ctx.organization.id)
  if (error) throw new Error(error.message)
  await writeAudit("job.favorite_updated", "job", jobId, { isFavorite })
  revalidatePath("/positions")
  revalidatePath("/favorites")
}

export async function deleteJob(jobId: string) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  const { data: job, error: lookupError } = await supabase
    .from("jobs")
    .select("user_id")
    .eq("id", jobId)
    .eq("organization_id", ctx.organization.id)
    .single()
  if (lookupError) throw new Error(lookupError.message)
  if (!canManageOwnedResource(ctx, job?.user_id)) throw new Error("没有权限删除该岗位")
  const { error } = await supabase.from("jobs").delete().eq("id", jobId).eq("organization_id", ctx.organization.id)
  if (error) throw new Error(error.message)
  await writeAudit("job.deleted", "job", jobId)
  revalidatePath("/positions")
  revalidatePath("/dashboard")
  revalidatePath("/board")
  revalidatePath("/favorites")
}

export async function recordJobExport(jobIds: string[]) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  await Promise.all([
    logUsage("export", jobIds[0] || null),
    writeAudit("jobs.exported", "jobs", jobIds[0] || null, { count: jobIds.length }),
  ])
  revalidatePath("/admin/usage")
}

export async function updateJobHiringStatus(jobId: string, hiringStatus: "hiring" | "paused") {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  const { error } = await supabase
    .from("jobs")
    .update({ hiring_status: hiringStatus })
    .eq("id", jobId)
    .eq("organization_id", ctx.organization.id)
  if (error) throw new Error(error.message)
  await writeAudit("job.hiring_status_updated", "job", jobId, { hiringStatus })
  revalidatePath("/positions")
  revalidatePath("/admin/jobs")
}

export async function refreshJobListings(inputJobs: ImportJobInput[]): Promise<{ added: number; updated: number; paused: number }> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return { added: 0, updated: 0, paused: 0 }
  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()

  const incomingKeys = new Set(inputJobs.map((job) =>
    `${job.company}|${job.title}|${job.city || ""}`.toLowerCase()
  ))

  const { data: existing } = await supabase
    .from("jobs")
    .select("id, dedupe_key")
    .eq("organization_id", ctx.organization.id)

  const existingKeys = new Map((existing || []).map((j: { id: string; dedupe_key: string }) => [j.dedupe_key, j.id]))

  let added = 0
  let updated = 0

  for (const job of inputJobs) {
    const dedupeKey = `${job.company}|${job.title}|${job.city || ""}`.toLowerCase()
    const row = {
      organization_id: ctx.organization.id,
      user_id: ctx.user.id,
      title: job.title,
      company: job.company,
      city: job.city || "",
      salary: job.salary || "",
      education: job.education || "",
      experience: job.experience || "",
      source: job.source || "system",
      source_url: job.source_url || "",
      contact_phone: job.contact_phone || "",
      raw_text: job.raw_text || job.rawText || "",
      description: job.description || "",
      keywords: job.keywords || [],
      status: "not_applied",
      hiring_status: "hiring",
    }

    if (existingKeys.has(dedupeKey)) {
      const existingId = existingKeys.get(dedupeKey)!
      await supabase.from("jobs").update({ ...row, hiring_status: "hiring" }).eq("id", existingId)
      updated++
    } else {
      const { error } = await supabase.from("jobs").insert(row)
      if (!error) added++
    }
  }

  const existingIdsToPause = (existing || [])
    .filter((j: { dedupe_key: string }) => !incomingKeys.has(j.dedupe_key))
    .map((j: { id: string }) => j.id)

  let paused = 0
  if (existingIdsToPause.length > 0) {
    const { error } = await supabase
      .from("jobs")
      .update({ hiring_status: "paused" })
      .in("id", existingIdsToPause)
      .eq("organization_id", ctx.organization.id)
    if (!error) paused = existingIdsToPause.length
  }

  await writeAudit("jobs.refreshed", "jobs", null, { added, updated, paused })
  revalidatePath("/positions")
  revalidatePath("/dashboard")
  revalidatePath("/admin/jobs")
  return { added, updated, paused }
}

export async function refreshPositionsData(): Promise<{ updated: number; timestamp: string }> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) {
    revalidatePath("/positions")
    revalidatePath("/favorites")
    return { updated: demoJobs.filter((j) => j.hiring_status === "hiring").length, timestamp: new Date().toISOString() }
  }
  const result = await refreshJobListings([])
  revalidatePath("/positions")
  revalidatePath("/favorites")
  return { updated: result.added + result.updated, timestamp: new Date().toISOString() }
}

export async function createResume(input: CreateResumeInput): Promise<Resume> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) {
    return {
      id: `demo-resume-${Date.now()}`,
      organization_id: demoOrganization.id,
      user_id: demoUser.id,
      file_name: input.file_name,
      file_path: input.file_path || null,
      file_size: input.file_size || null,
      file_type: input.file_type === "text" ? null : input.file_type || null,
      raw_text: input.raw_text,
      profile_data: input.profile_data || {},
      is_primary: Boolean(input.is_primary),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  }

  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  if (input.is_primary) {
    await supabase.from("resumes").update({ is_primary: false }).eq("organization_id", ctx.organization.id).eq("user_id", ctx.user.id)
  }
  const { data, error } = await supabase.from("resumes").insert({
    organization_id: ctx.organization.id,
    user_id: ctx.user.id,
    file_name: input.file_name,
    file_path: input.file_path || null,
    file_size: input.file_size || null,
    file_type: input.file_type === "text" ? null : input.file_type || null,
    raw_text: input.raw_text,
    profile_data: input.profile_data || {},
    is_primary: Boolean(input.is_primary),
  }).select().single()
  if (error) throw new Error(error.message)
  await writeAudit("resume.created", "resume", data.id, { fileName: input.file_name })
  revalidatePath("/dashboard")
  return data as Resume
}

export async function listResumes(): Promise<Resume[]> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return demoResumes
  const ctx = await getTenantContext()
  if (!ctx.user) return []
  const supabase = await createServerSupabase()
  let query = supabase.from("resumes").select("*")
  if (ctx.role !== "platform_admin") {
    if (!ctx.organization) return []
    query = query.eq("organization_id", ctx.organization.id)
  }
  if (ctx.role === "student") query = query.eq("user_id", ctx.user.id)
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data as Resume[]
}

export async function runAnalysis(
  input: AnalyzeInput,
  opts?: { jobId?: string | null; resumeId?: string | null },
): Promise<AnalysisResult> {
  const result = analyzeResume(input)
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return result

  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.from("resume_analyses").insert({
    organization_id: ctx.organization.id,
    user_id: ctx.user.id,
    resume_id: opts?.resumeId || null,
    job_id: opts?.jobId || null,
    resume_text: input.resumeText,
    job_text: input.jobText,
    target_role: input.targetRole,
    result_json: result,
    overall_score: result.overallScore,
    role_fit_score: result.roleFitScore,
    keyword_coverage_score: result.keywordCoverageScore,
    skill_coverage_score: result.skillCoverageScore,
    project_quality_score: result.projectQualityScore,
    expression_score: result.expressionScore,
    outcome_score: result.outcomeScore,
    matched_keywords: result.matchedKeywords,
    missing_keywords: result.missingKeywords,
  }).select().single()
  if (error) throw new Error(error.message)
  await Promise.all([
    logUsage("analyze", data.id),
    writeAudit("analysis.created", "resume_analysis", data.id, { targetRole: input.targetRole }),
  ])
  if (opts?.jobId && opts?.resumeId) {
    await upsertJobApplication(opts.jobId, "applied", opts.resumeId).catch(() => {})
  }
  if (opts?.jobId && getDataMode() === "supabase" && hasSupabaseConfig()) {
    const { data: job } = await supabase.from("jobs").select("user_id,organization_id").eq("id", opts.jobId).single()
    if (job && canManageOwnedResource(ctx, job.user_id)) {
      await supabase.from("jobs").update({ match_score: result.overallScore }).eq("id", opts.jobId).eq("organization_id", ctx.organization.id)
    }
  }
  revalidatePath("/history")
  revalidatePath("/dashboard")
  return result
}

export async function listAnalyses(): Promise<ResumeAnalysis[]> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return demoAnalyses
  const ctx = await getTenantContext()
  if (!ctx.user) return []
  const supabase = await createServerSupabase()
  let query = supabase.from("resume_analyses").select("*")
  if (ctx.role !== "platform_admin") {
    if (!ctx.organization) return []
    query = query.eq("organization_id", ctx.organization.id)
  }
  if (ctx.role === "student") query = query.eq("user_id", ctx.user.id)
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data as ResumeAnalysis[]
}

export async function deleteAnalysis(analysisId: string) {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return
  const ctx = ensureTenant(await getTenantContext())
  const supabase = await createServerSupabase()
  const { error } = await supabase.from("resume_analyses").delete().eq("id", analysisId).eq("organization_id", ctx.organization.id)
  if (error) throw new Error(error.message)
  await writeAudit("analysis.deleted", "resume_analysis", analysisId)
  revalidatePath("/history")
}

export async function listUsageLogs(): Promise<UsageLog[]> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return demoUsageLogs
  const ctx = await getTenantContext()
  if (!ctx.user) return []
  const supabase = await createServerSupabase()
  let query = supabase.from("usage_logs").select("*")
  if (ctx.role !== "platform_admin") {
    if (!ctx.organization) return []
    query = query.eq("organization_id", ctx.organization.id)
  }
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data as UsageLog[]
}

export async function getAdminSummary() {
  const [tenant, jobs, resumes, analyses, usageLogs] = await Promise.all([
    getTenantContext(),
    listJobs(),
    listResumes(),
    listAnalyses(),
    listUsageLogs(),
  ])
  const members = await listOrganizationMembers()
  return {
    users: members.length,
    jobs: jobs.length,
    resumes: resumes.length,
    analyses: analyses.length,
    usageLogs: usageLogs.length,
    mode: getDataMode(),
    organization: tenant.organization,
    plan: tenant.plan,
    role: tenant.role,
  }
}

export async function listAdminProfiles(): Promise<Profile[]> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return [demoProfile]
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data as Profile[]
}

export async function listOrganizationMembers(): Promise<OrganizationMember[]> {
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) return demoOrganizationMembers
  const ctx = await getTenantContext()
  if (!ctx.user) return []
  const supabase = await createServerSupabase()
  let query = supabase.from("organization_members").select("*")
  if (ctx.role !== "platform_admin") {
    if (!ctx.organization) return []
    query = query.eq("organization_id", ctx.organization.id)
  }
  const { data, error } = await query.order("created_at", { ascending: false })
  if (error) throw new Error(error.message)
  return data as OrganizationMember[]
}
