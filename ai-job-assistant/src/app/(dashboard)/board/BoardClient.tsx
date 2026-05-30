"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import { ArrowRight, Clock, ExternalLink, FileText } from "lucide-react"
import type { Job, JobApplication, JobStatus, Resume } from "@/types"
import { setJobStatusAction, upsertJobApplicationAction } from "@/lib/data/actions"

const STATUS_COLUMNS: { value: JobStatus; label: string }[] = [
  { value: "not_applied", label: "未投递" },
  { value: "applied", label: "已投递" },
  { value: "interviewing", label: "面试中" },
  { value: "rejected", label: "已淘汰" },
  { value: "offered", label: "已录用" },
  { value: "archived", label: "已归档" },
]

function formatSince(iso: string) {
  if (!iso) return ""
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "刚刚"
  if (mins < 60) return `${mins} 分钟前`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} 小时前`
  return `${Math.floor(hours / 24)} 天前`
}

export default function BoardClient({
  initialJobs,
  initialResumes,
  initialApplications,
}: {
  initialJobs: Job[]
  initialResumes: Resume[]
  initialApplications: JobApplication[]
}) {
  const [jobs, setJobs] = useState(initialJobs)
  const [applications, setApplications] = useState(initialApplications)
  const [isPending, startTransition] = useTransition()

  const appByJobId = useMemo(() => {
    const map = new Map<string, JobApplication>()
    for (const app of applications) {
      map.set(app.job_id, app)
    }
    return map
  }, [applications])

  const resumeById = useMemo(() => {
    const map = new Map<string, Resume>()
    for (const r of initialResumes) {
      map.set(r.id, r)
    }
    return map
  }, [initialResumes])

  const grouped = useMemo(
    () => STATUS_COLUMNS.map((status) => ({ ...status, jobs: jobs.filter((job) => job.status === status.value) })),
    [jobs],
  )

  function handleStatusChange(id: string, status: JobStatus, resumeId?: string | null) {
    setJobs((prev) => prev.map((job) => (job.id === id ? { ...job, status, updated_at: new Date().toISOString() } : job)))
    startTransition(() => {
      void setJobStatusAction(id, status)
      void upsertJobApplicationAction(id, status, resumeId || null)
    })
    // Optimistically update local applications map
    setApplications((prev) => {
      const existing = prev.find((a) => a.job_id === id)
      if (existing) {
        return prev.map((a) => a.job_id === id ? { ...a, status, resume_id: resumeId || a.resume_id } : a)
      }
      return [...prev, {
        id: `optimistic-${id}`,
        organization_id: null,
        user_id: "",
        job_id: id,
        resume_id: resumeId || null,
        status,
        applied_at: status !== "not_applied" && status !== "archived" ? new Date().toISOString() : null,
        notes: "",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }]
    })
  }

  function handleResumeChange(id: string, resumeId: string) {
    const job = jobs.find((j) => j.id === id)
    const currentStatus = job?.status || "not_applied"
    setApplications((prev) => {
      const existing = prev.find((a) => a.job_id === id)
      if (existing) {
        return prev.map((a) => a.job_id === id ? { ...a, resume_id: resumeId } : a)
      }
      return [...prev, {
        id: `optimistic-${id}`,
        organization_id: null,
        user_id: "",
        job_id: id,
        resume_id: resumeId,
        status: currentStatus,
        applied_at: null,
        notes: "",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }]
    })
    startTransition(() => {
      void upsertJobApplicationAction(id, currentStatus, resumeId)
    })
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Application Board</p>
            <h1 className="mt-2 text-2xl font-bold text-foreground">投递看板</h1>
            <p className="mt-1 text-sm text-muted-foreground">按状态管理岗位流转，关联投递简历。</p>
          </div>
          <Link
            href="/positions"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-foreground px-4 py-3 text-sm font-bold text-background shadow-lg shadow-foreground/15 transition hover:bg-foreground/90"
          >
            浏览岗位信息
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>

      {jobs.length ? (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {grouped.map((group) => (
            <div key={group.value} className="min-h-64 rounded-xl border border-border bg-card p-4">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-bold text-foreground">{group.label}</h2>
                <span className="grid size-7 place-items-center rounded-md bg-muted text-sm font-bold text-muted-foreground">
                  {group.jobs.length}
                </span>
              </div>
              <div className="grid gap-3">
                {group.jobs.length ? (
                  group.jobs.map((job) => {
                    const app = appByJobId.get(job.id)
                    const linkedResume = app?.resume_id ? resumeById.get(app.resume_id) : null
                    return (
                      <article key={job.id} className="rounded-lg border border-border bg-secondary p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-bold leading-6 text-foreground">{job.title}</h3>
                            <p className="mt-1 text-xs font-semibold text-muted-foreground">{job.company} · {job.city || "不限城市"}</p>
                          </div>
                          <Link
                            href={`/positions/${job.id}`}
                            className="grid size-8 shrink-0 place-items-center rounded-md border border-input bg-card text-muted-foreground transition hover:text-primary"
                          >
                            <ExternalLink size={15} />
                          </Link>
                        </div>
                        <p className="mt-3 text-xs font-bold text-primary">{job.salary || "薪资面议"}</p>
                        <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground/60">
                          <Clock size={11} />
                          {formatSince(job.updated_at || job.created_at)} 更新
                        </p>

                        {/* Linked resume indicator */}
                        {linkedResume ? (
                          <div className="mt-2 flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                            <FileText size={12} />
                            <span className="truncate">{linkedResume.file_name}</span>
                          </div>
                        ) : (
                          <div className="mt-2">
                            <select
                              value={app?.resume_id || ""}
                              disabled={isPending}
                              onChange={(e) => {
                                if (e.target.value) handleResumeChange(job.id, e.target.value)
                              }}
                              className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-muted-foreground outline-none transition focus:border-primary disabled:opacity-60"
                            >
                              <option value="">关联简历...</option>
                              {initialResumes.map((r) => (
                                <option key={r.id} value={r.id}>{r.file_name}</option>
                              ))}
                            </select>
                          </div>
                        )}

                        <select
                          value={job.status}
                          disabled={isPending}
                          onChange={(event) => handleStatusChange(job.id, event.target.value as JobStatus, app?.resume_id)}
                          className="mt-2 h-9 w-full rounded-md border border-input bg-background px-2 text-xs font-bold text-foreground/80 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/20 disabled:opacity-60"
                        >
                          {STATUS_COLUMNS.map((status) => (
                            <option key={status.value} value={status.value}>{status.label}</option>
                          ))}
                        </select>
                      </article>
                    )
                  })
                ) : (
                  <div className="grid min-h-28 place-items-center rounded-lg border border-dashed border-border bg-secondary text-sm font-bold text-muted-foreground">
                    暂无岗位
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      ) : (
        <div className="rounded-xl border border-dashed border-primary/30 bg-card p-10 text-center">
          <h2 className="text-xl font-bold text-foreground">还没有岗位记录</h2>
          <p className="mt-3 text-sm text-muted-foreground">前往岗位信息浏览招聘信息，追踪你的投递进度。</p>
          <Link
            href="/positions"
            className="mt-5 inline-flex rounded-lg bg-foreground px-4 py-3 text-sm font-bold text-background shadow-lg shadow-foreground/15 transition hover:bg-foreground/90"
          >
            浏览岗位信息
          </Link>
        </div>
      )}
    </div>
  )
}
