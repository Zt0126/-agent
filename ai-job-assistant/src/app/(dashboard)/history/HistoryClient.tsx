"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Trash2 } from "lucide-react"
import type { ResumeAnalysis } from "@/types"
import { deleteAnalysisAction } from "@/lib/data/actions"

function formatTime(iso: string) {
  if (!iso) return ""
  const date = new Date(iso)
  return date.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
}

function matchedKeywords(record: ResumeAnalysis) {
  return record.matched_keywords?.length ? record.matched_keywords : record.result_json?.matchedKeywords || []
}

export default function HistoryClient({ initialHistory }: { initialHistory: ResumeAnalysis[] }) {
  const [history, setHistory] = useState(initialHistory)
  const [isPending, startTransition] = useTransition()

  function handleDelete(id: string) {
    setHistory((prev) => prev.filter((record) => record.id !== id))
    startTransition(() => void deleteAnalysisAction(id))
  }

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Cloud Storage</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">历史记录</h1>
        <p className="mt-1 max-w-3xl text-sm leading-7 text-muted-foreground">
          所有分析报告统一归档到机构工作区，便于复盘学生能力变化和岗位匹配趋势。
        </p>
      </div>

      {history.length ? (
        <div className="grid gap-3">
          {history.map((record) => (
            <article
              key={record.id}
              className="grid gap-4 rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 md:grid-cols-[1fr_auto]"
            >
              <Link href={`/history/${record.id}`} className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    {record.target_role || "目标岗位"}
                  </span>
                  <span className="text-xs font-bold text-muted-foreground/60">{formatTime(record.created_at)}</span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-foreground">综合匹配分 {Math.round(record.overall_score || 0)}</h3>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                    style={{ width: `${Math.round(record.overall_score || 0)}%` }}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {matchedKeywords(record).slice(0, 4).map((keyword) => (
                    <span key={keyword} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">{keyword}</span>
                  ))}
                </div>
              </Link>

              <div className="flex items-center gap-3 md:justify-end">
                <Link
                  href={`/history/${record.id}`}
                  className="rounded-lg border border-input px-4 py-2 text-sm font-bold text-foreground/80 transition hover:bg-secondary"
                >
                  查看详情
                </Link>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDelete(record.id)}
                  className="grid size-10 place-items-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive transition hover:bg-destructive/20 disabled:opacity-60"
                  aria-label="删除历史记录"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-primary/30 bg-card p-10 text-center">
          <h2 className="text-xl font-bold text-foreground">暂无历史记录</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            完成一次工作台分析后，报告会自动保存到你的账户。
          </p>
          <Link
            href="/workspace"
            className="mt-5 inline-flex rounded-lg bg-foreground px-4 py-3 text-sm font-bold text-background shadow-lg shadow-foreground/15 transition hover:bg-foreground/90"
          >
            去生成第一份报告
          </Link>
        </div>
      )}
    </div>
  )
}
