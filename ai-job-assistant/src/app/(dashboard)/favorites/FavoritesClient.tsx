"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import { Download, Heart, Search, SlidersHorizontal, Trash2 } from "lucide-react"
import type { Job, JobStatus } from "@/types"
import { deleteJobAction, recordJobExportAction, setJobFavoriteAction, setJobStatusAction } from "@/lib/data/actions"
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
const defaultFilters = { keyword: "", city: "", education: "", source: "", match: "" }

function unique(jobs: Job[], field: keyof Job) {
  return Array.from(new Set(jobs.map((job) => job[field]).filter(Boolean))).sort() as string[]
}

function escapeCsv(value: string | number | null | undefined) {
  const text = String(value ?? "")
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export default function FavoritesClient({ initialJobs }: { initialJobs: Job[] }) {
  const [filters, setFilters] = useState(defaultFilters)
  const [jobs, setJobs] = useState(initialJobs)
  const [isPending, startTransition] = useTransition()

  const filterOptions = useMemo(
    () => ({
      cities: unique(jobs, "city"),
      educations: mergeOptions(EDUCATION_LEVELS, unique(jobs, "education")),
      sources: mergeOptions(JOB_SOURCES, unique(jobs, "source")),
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
          (!filters.education || job.education === filters.education) &&
          (!filters.source || job.source === filters.source) &&
          (!filters.match || (job.match_score ?? 0) >= Number(filters.match))
        )
      }),
    [jobs, filters],
  )

  function patchJob(id: string, patch: Partial<Job>) {
    setJobs((prev) => prev.map((job) => (job.id === id ? { ...job, ...patch } : job)))
  }

  function unfavoriteJob(job: Job) {
    patchJob(job.id, { is_favorite: false })
    startTransition(() => void setJobFavoriteAction(job.id, false))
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
    const header = ["岗位", "公司", "城市", "薪资", "学历", "来源", "状态", "匹配度"]
    const rows = visibleJobs.map((job) => [
      job.title,
      job.company,
      job.city,
      job.salary,
      job.education,
      job.source,
      statusLabel.get(job.status) ?? job.status,
      job.match_score,
    ])
    const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n")
    const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `jobradar-favorites-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    startTransition(() => void recordJobExportAction(visibleJobs.map((job) => job.id)))
  }

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-600">Saved Jobs</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">收藏岗位</h1>
        <p className="mt-1 text-sm text-slate-500">集中管理你收藏的重点岗位，支持筛选、状态更新、取消收藏和导出。</p>
      </div>

      <section className="mb-6 rounded-xl border border-slate-100 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-rose-600" />
          <h2 className="text-lg font-bold text-slate-900">筛选岗位</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <label className="grid gap-2 md:col-span-2 xl:col-span-2">
            <span className="text-sm font-bold text-slate-700">关键词</span>
            <div className="relative">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={filters.keyword}
                onChange={(event) => setFilters((current) => ({ ...current, keyword: event.target.value }))}
                placeholder="岗位/公司/JD"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm font-semibold outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
              />
            </div>
          </label>
          <SelectField label="城市" value={filters.city} onChange={(value) => setFilters((current) => ({ ...current, city: value }))} options={filterOptions.cities} />
          <SelectField label="学历" value={filters.education} onChange={(value) => setFilters((current) => ({ ...current, education: value }))} options={filterOptions.educations} />
          <SelectField label="来源" value={filters.source} onChange={(value) => setFilters((current) => ({ ...current, source: value }))} options={filterOptions.sources} />
          <label className="grid gap-2">
            <span className="text-sm font-bold text-slate-700">匹配度</span>
            <select
              value={filters.match}
              onChange={(event) => setFilters((current) => ({ ...current, match: event.target.value }))}
              className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
            >
              <option value="">不限</option>
              <option value="60">60+</option>
              <option value="75">75+</option>
              <option value="85">85+</option>
            </select>
          </label>
        </div>
      </section>

      <section className="grid gap-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-bold text-slate-600">共 {visibleJobs.length} / {jobs.length} 个收藏</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={exportVisibleJobs}
              disabled={!visibleJobs.length || isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
            >
              <Download size={15} />导出 CSV
            </button>
            <button
              onClick={() => setFilters(defaultFilters)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
            >
              清空筛选
            </button>
          </div>
        </div>

        {visibleJobs.length ? (
          visibleJobs.map((job) => (
            <article key={job.id} className="rounded-xl border border-slate-100 bg-white p-5 transition hover:border-rose-200">
              <div className="grid gap-5 lg:grid-cols-[1fr_160px]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/jobs/${job.id}`} className="text-xl font-bold text-slate-900 transition hover:text-rose-700">
                      {job.title}
                    </Link>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                      {statusLabel.get(job.status) ?? job.status}
                    </span>
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600">已收藏</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    {job.company} · {job.city || "不限城市"} · {job.salary || "薪资面议"} · {job.education || "学历不限"} · {job.source}{job.contact_phone ? ` · ${job.contact_phone}` : ""}
                  </p>
                  <p className="mt-3 line-clamp-2 text-sm leading-7 text-slate-600">{job.raw_text || job.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {job.keywords.slice(0, 6).map((keyword) => (
                      <span key={keyword} className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">{keyword}</span>
                    ))}
                  </div>
                </div>
                <div className="grid gap-3">
                  <div className="grid place-items-center rounded-lg bg-gradient-to-br from-slate-950 via-rose-950 to-rose-800 p-4 text-white">
                    <span className="text-4xl font-bold">{job.match_score}</span>
                    <span className="mt-1 text-xs font-bold text-rose-200">匹配度</span>
                  </div>
                  <button
                    disabled={isPending}
                    onClick={() => unfavoriteJob(job)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-bold text-rose-600 transition hover:bg-white hover:border-rose-300 disabled:opacity-60"
                  >
                    <Heart size={16} fill="currentColor" />
                    取消收藏
                  </button>
                  <select
                    value={job.status}
                    disabled={isPending}
                    onChange={(event) => updateStatus(job, event.target.value as JobStatus)}
                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-100 disabled:opacity-60"
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status.value} value={status.value}>{status.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => removeJob(job)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                  >
                    <Trash2 size={16} />
                    删除
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-rose-200 bg-white p-10 text-center">
            <Heart size={48} className="mx-auto mb-4 text-rose-200" />
            <h2 className="text-xl font-bold text-slate-900">暂无收藏岗位</h2>
            <p className="mt-3 text-sm text-slate-500">
              在
              <Link href="/jobs" className="font-bold text-rose-600 hover:underline">岗位库</Link>
              中点击心形图标收藏感兴趣的岗位，它们会出现在这里。
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold outline-none transition focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
      >
        <option value="">不限</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}
