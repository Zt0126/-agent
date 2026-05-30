"use client"

import { useMemo, useState, useTransition } from "react"
import { Download, Heart, Loader2, MapPin, Phone, RefreshCw, Search, SlidersHorizontal, Sparkles, Trash2, Building2, X } from "lucide-react"
import type { Job, JobStatus } from "@/types"
import { batchComputeMatchScoresAction, deleteJobAction, recordJobExportAction, refreshPositionsAction, setJobFavoriteAction, setJobStatusAction } from "@/lib/data/actions"
import { EDUCATION_LEVELS, JOB_SOURCES, mergeOptions } from "@/lib/constants"

const STATUS_OPTIONS: { value: JobStatus; label: string }[] = [
  { value: "not_applied", label: "未投递" },
  { value: "applied", label: "已投递" },
  { value: "interviewing", label: "面试中" },
  { value: "rejected", label: "已淘汰" },
  { value: "offered", label: "已录用" },
  { value: "archived", label: "已归档" },
]

const statusLabel = new Map(STATUS_OPTIONS.map((item) => [item.value, item.label]))
const defaultFilters = { keyword: "", city: "", degree: "", source: "", match: "", hiringStatus: "" }

function unique(jobs: Job[], field: keyof Job) {
  return Array.from(new Set(jobs.map((job) => job[field]).filter(Boolean))).sort() as string[]
}

function escapeCsv(value: string | number | null | undefined) {
  const text = String(value ?? "")
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export default function PositionsClient({ initialJobs }: { initialJobs: Job[] }) {
  const [resumeText, setResumeText] = useState("")
  const [filters, setFilters] = useState(defaultFilters)
  const [jobs, setJobs] = useState(initialJobs)
  const [lastUpdated, setLastUpdated] = useState(new Date().toISOString())
  const [isPending, startTransition] = useTransition()
  const [computingScores, setComputingScores] = useState(false)
  const [citySearch, setCitySearch] = useState("")
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false)

  function handleRefresh() {
    startTransition(async () => {
      const result = await refreshPositionsAction()
      setLastUpdated(result.timestamp)
    })
  }

  function handleComputeMatchScores() {
    if (!resumeText.trim() || computingScores) return
    setComputingScores(true)
    startTransition(async () => {
      try {
        const scores = await batchComputeMatchScoresAction(resumeText)
        setJobs((prev) => prev.map((job) => ({
          ...job,
          match_score: scores[job.id] ?? job.match_score,
        })))
      } finally {
        setComputingScores(false)
      }
    })
  }

  const filterOptions = useMemo(
    () => ({
      cities: unique(jobs, "city"),
      degrees: mergeOptions(EDUCATION_LEVELS, unique(jobs, "education")),
      sources: mergeOptions(JOB_SOURCES, unique(jobs, "source")),
    }),
    [jobs],
  )

  const hiringStats = useMemo(
    () => ({
      hiring: jobs.filter((job) => job.hiring_status === "hiring").length,
      paused: jobs.filter((job) => job.hiring_status === "paused").length,
    }),
    [jobs],
  )

  const visibleJobs = useMemo(
    () =>
      jobs.filter((job) => {
        const keyword = filters.keyword.trim().toLowerCase()
        const haystack = `${job.title} ${job.company} ${job.raw_text} ${job.description}`.toLowerCase()
        return (
          (!keyword || haystack.includes(keyword)) &&
          (!filters.city || job.city === filters.city) &&
          (!filters.degree || job.education === filters.degree) &&
          (!filters.source || job.source === filters.source) &&
          (!filters.match || (job.match_score ?? 0) >= Number(filters.match)) &&
          (!filters.hiringStatus || job.hiring_status === filters.hiringStatus)
        )
      }),
    [jobs, filters],
  )

  function patchJob(id: string, patch: Partial<Job>) {
    setJobs((prev) => prev.map((job) => (job.id === id ? { ...job, ...patch } : job)))
  }

  function updateFavorite(job: Job) {
    const nextValue = !job.is_favorite
    patchJob(job.id, { is_favorite: nextValue })
    startTransition(() => void setJobFavoriteAction(job.id, nextValue))
  }

  function updateStatus(job: Job, status: JobStatus) {
    patchJob(job.id, { status })
    startTransition(() => void setJobStatusAction(job.id, status))
  }

  function removeJob(job: Job) {
    setJobs((prev) => prev.filter((item) => item.id !== job.id))
    startTransition(() => void deleteJobAction(job.id))
  }

  function exportVisibleJobs() {
    const header = ["岗位", "公司", "城市", "薪资", "学历", "来源", "招聘状态", "投递状态", "匹配度"]
    const rows = visibleJobs.map((job) => [
      job.title,
      job.company,
      job.city,
      job.salary,
      job.education,
      job.source,
      job.hiring_status === "hiring" ? "在招" : "停招",
      statusLabel.get(job.status) ?? job.status,
      job.match_score,
    ])
    const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n")
    const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `jobradar-positions-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    startTransition(() => void recordJobExportAction(visibleJobs.map((job) => job.id)))
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <Building2 size={24} className="text-primary" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Job Information</p>
            <h1 className="mt-1 text-2xl font-bold text-foreground">岗位信息</h1>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-4">
          <p className="text-sm text-muted-foreground">
            共 {jobs.length} 个岗位，其中
            <span className="mx-1 font-bold text-emerald-600 dark:text-emerald-400">在招 {hiringStats.hiring} 个</span>，
            <span className="font-bold text-muted-foreground/60">停招 {hiringStats.paused} 个</span>
          </p>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary/20 disabled:opacity-50"
          >
            <RefreshCw size={14} className={isPending ? "animate-spin" : ""} />
            刷新数据
          </button>
          <span className="text-xs text-muted-foreground/60">
            最近更新：{new Date(lastUpdated).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
      </div>

      {/* City / Region Selector */}
      <section className="mb-6 rounded-xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center gap-2">
          <MapPin size={18} className="text-primary" />
          <h2 className="text-sm font-bold text-foreground/80">选择地区</h2>
          {filters.city && (
            <button
              onClick={() => { setFilters((f) => ({ ...f, city: "" })); setCitySearch("") }}
              className="ml-auto inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-xs font-bold text-muted-foreground hover:bg-muted/80"
            >
              <X size={12} /> 清除
            </button>
          )}
        </div>
        <div className="relative">
          <div className="relative">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={citySearch}
              onChange={(e) => { setCitySearch(e.target.value); setCityDropdownOpen(true) }}
              onFocus={() => setCityDropdownOpen(true)}
              onBlur={() => setTimeout(() => setCityDropdownOpen(false), 200)}
              placeholder={filters.city || "搜索城市..."}
              className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm font-semibold outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/20"
            />
          </div>
          {cityDropdownOpen && (
            <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-border bg-card shadow-lg">
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, city: "" })); setCitySearch(""); setCityDropdownOpen(false) }}
                className={`flex w-full items-center justify-between px-4 py-2.5 text-sm font-bold transition hover:bg-secondary ${
                  !filters.city ? "bg-primary/10 text-primary" : "text-foreground"
                }`}
              >
                全部
                <span className="text-xs text-muted-foreground">{jobs.length}</span>
              </button>
              {filterOptions.cities
                .filter((city) => !citySearch || city.toLowerCase().includes(citySearch.toLowerCase()))
                .map((city) => {
                  const count = jobs.filter((j) => j.city === city).length
                  const isSelected = filters.city === city
                  return (
                    <button
                      key={city}
                      type="button"
                      onMouseDown={(e) => { e.preventDefault(); setFilters((f) => ({ ...f, city })); setCitySearch(city); setCityDropdownOpen(false) }}
                      className={`flex w-full items-center justify-between px-4 py-2.5 text-sm font-bold transition hover:bg-secondary ${
                        isSelected ? "bg-primary/10 text-primary" : "text-foreground"
                      }`}
                    >
                      {city}
                      <span className="text-xs text-muted-foreground">{count}</span>
                    </button>
                  )
                })}
              {citySearch && !filterOptions.cities.some((city) => city.toLowerCase().includes(citySearch.toLowerCase())) && (
                <p className="px-4 py-3 text-sm text-muted-foreground">未找到匹配的城市</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Resume Match Section */}
      <section className="mb-6 rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-primary" />
            <h2 className="text-lg font-bold text-foreground">简历匹配基准</h2>
          </div>
          <button
            type="button"
            onClick={handleComputeMatchScores}
            disabled={!resumeText.trim() || computingScores}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
          >
            {computingScores ? (
              <><Loader2 size={16} className="animate-spin" /> 计算中...</>
            ) : (
              <><Sparkles size={16} /> 计算匹配度</>
            )}
          </button>
        </div>
        <textarea
          value={resumeText}
          onChange={(event) => setResumeText(event.target.value)}
          placeholder="粘贴你的简历文本，点击「计算匹配度」后 AI 将对比所有岗位描述，精确计算每个岗位的匹配分..."
          className="min-h-32 w-full rounded-lg border border-input bg-muted px-4 py-3 text-sm outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/20"
        />
        <p className="mt-2 text-xs text-muted-foreground">
          匹配度计算基于 33 项关键词规则（技术技能、AI工具、数据能力、项目经验等 6 个维度），与每个岗位的 JD 文本逐项对比评分。
        </p>
      </section>

      {/* Filters */}
      <section className="mb-6 rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-cyan-600 dark:text-cyan-400" />
          <h2 className="text-lg font-bold text-foreground">筛选岗位</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <label className="grid gap-2 md:col-span-2 xl:col-span-2">
            <span className="text-sm font-bold text-foreground/80">关键词</span>
            <div className="relative">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={filters.keyword}
                onChange={(event) => setFilters((current) => ({ ...current, keyword: event.target.value }))}
                placeholder="岗位/公司/JD"
                className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm font-semibold outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/20"
              />
            </div>
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-bold text-foreground/80">招聘状态</span>
            <select
              value={filters.hiringStatus}
              onChange={(event) => setFilters((current) => ({ ...current, hiringStatus: event.target.value }))}
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-semibold outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/20"
            >
              <option value="">全部</option>
              <option value="hiring">在招</option>
              <option value="paused">停招</option>
            </select>
          </label>
          <SelectField label="学历" value={filters.degree} onChange={(value) => setFilters((current) => ({ ...current, degree: value }))} options={filterOptions.degrees} />
          <SelectField label="来源" value={filters.source} onChange={(value) => setFilters((current) => ({ ...current, source: value }))} options={filterOptions.sources} />
          <label className="grid gap-2">
            <span className="text-sm font-bold text-foreground/80">匹配度</span>
            <select
              value={filters.match}
              onChange={(event) => setFilters((current) => ({ ...current, match: event.target.value }))}
              className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-semibold outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/20"
            >
              <option value="">不限</option>
              <option value="60">60+</option>
              <option value="75">75+</option>
              <option value="85">85+</option>
            </select>
          </label>
        </div>
      </section>

      {/* Job List */}
      <section className="grid gap-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-bold text-muted-foreground">
            筛选结果：{visibleJobs.length} 个岗位
            {filters.city && ` · ${filters.city}`}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={exportVisibleJobs}
              disabled={!visibleJobs.length || isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm font-bold text-primary transition hover:bg-primary/20 disabled:opacity-50"
            >
              <Download size={15} />导出 CSV
            </button>
            <button
              onClick={() => setFilters(defaultFilters)}
              className="rounded-lg border border-input bg-card px-3 py-2 text-sm font-bold text-muted-foreground transition hover:bg-secondary"
            >
              清空筛选
            </button>
          </div>
        </div>

        {visibleJobs.length ? (
          visibleJobs.map((job) => (
            <article key={job.id} className="rounded-xl border border-border bg-card p-5 transition hover:border-primary/30 hover:shadow-sm">
              <div className="grid gap-5 lg:grid-cols-[1fr_160px]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold text-foreground">{job.title}</h3>
                    {job.hiring_status === "hiring" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <span className="size-1.5 rounded-full bg-emerald-500" />在招
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-muted-foreground/40" />停招
                      </span>
                    )}
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                      {statusLabel.get(job.status) ?? job.status}
                    </span>
                    {job.is_favorite && <span className="rounded-full bg-destructive/10 px-3 py-1 text-xs font-bold text-destructive">已收藏</span>}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {job.company} · {job.city || "不限城市"} · {job.salary || "薪资面议"} · {job.education || "学历不限"} · {job.source}{job.contact_phone ? ` · ${job.contact_phone}` : ""}
                  </p>
                  <p className="mt-3 line-clamp-2 text-sm leading-7 text-foreground/70">{job.raw_text || job.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {job.keywords.slice(0, 6).map((keyword) => (
                      <span key={keyword} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{keyword}</span>
                    ))}
                  </div>
                </div>
                <div className="grid gap-3">
                  <div className="grid place-items-center rounded-lg bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-800 p-4 text-white">
                    <span className="text-4xl font-bold">{job.match_score}</span>
                    <span className="mt-1 text-xs font-bold text-cyan-100">匹配度</span>
                  </div>
                  <button
                    disabled={isPending}
                    onClick={() => updateFavorite(job)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-bold text-destructive transition hover:bg-card disabled:opacity-60"
                  >
                    <Heart size={16} fill={job.is_favorite ? "currentColor" : "none"} />
                    {job.is_favorite ? "取消收藏" : "收藏"}
                  </button>
                  <select
                    value={job.status}
                    disabled={isPending}
                    onChange={(event) => updateStatus(job, event.target.value as JobStatus)}
                    className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-bold text-foreground/80 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/20 disabled:opacity-60"
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status.value} value={status.value}>{status.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => removeJob(job)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-input bg-card px-3 py-2 text-sm font-bold text-muted-foreground transition hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:opacity-60"
                  >
                    <Trash2 size={16} />
                    删除
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-primary/30 bg-card p-10 text-center">
            <h2 className="text-xl font-bold text-foreground">没有符合条件的岗位</h2>
            <p className="mt-3 text-sm text-muted-foreground">尝试调整筛选条件，或清除地区选择查看更多岗位。</p>
          </div>
        )}
      </section>
    </div>
  )
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-foreground/80">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-semibold outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/20"
      >
        <option value="">不限</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}
