"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Briefcase,
  CheckCircle2,
  ChevronDown,
  FileText,
  Loader2,
  PenLine,
  Search,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react"
import type { Job } from "@/types"
import { createResumeAction, listJobsAction, runAnalysisAction } from "@/lib/data/actions"
import { parseResumeFile, SCANNED_PDF_MESSAGE } from "@/lib/services/parsing/resume-parser"

interface AnalysisResult {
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
}

interface FormData {
  identity: string
  targetRole: string
  targetCity: string
  expectedSalary: string
  resumeText: string
  jobText: string
}

const initialForm: FormData = {
  identity: "",
  targetRole: "",
  targetCity: "",
  expectedSalary: "",
  resumeText: "",
  jobText: "",
}

export default function WorkspacePage() {
  const [formData, setFormData] = useState<FormData>(initialForm)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  // File upload state
  const [uploading, setUploading] = useState(false)
  const [uploadedFileName, setUploadedFileName] = useState("")
  const [uploadError, setUploadError] = useState("")

  // Job selector state
  const [jobs, setJobs] = useState<Job[]>([])
  const [jobsLoading, setJobsLoading] = useState(false)
  const [jobSearchOpen, setJobSearchOpen] = useState(false)
  const [jobSearch, setJobSearch] = useState("")
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const jobDropdownRef = useRef<HTMLDivElement>(null)

  const canAnalyze = useMemo(
    () => formData.resumeText.trim().length >= 20 && formData.jobText.trim().length >= 20 && Boolean(formData.targetRole),
    [formData],
  )

  // Load jobs on mount
  useEffect(() => {
    async function loadJobs() {
      setJobsLoading(true)
      try {
        const data = await listJobsAction()
        setJobs(data)
      } catch {
        // silent fail - job selector just stays empty
      } finally {
        setJobsLoading(false)
      }
    }
    loadJobs()
  }, [])

  // Close job dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (jobDropdownRef.current && !jobDropdownRef.current.contains(e.target as Node)) {
        setJobSearchOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Filtered jobs
  const filteredJobs = useMemo(() => {
    if (!jobSearch.trim()) return jobs
    const kw = jobSearch.toLowerCase()
    return jobs.filter(
      (job) =>
        job.title.toLowerCase().includes(kw) ||
        job.company.toLowerCase().includes(kw) ||
        (job.raw_text || "").toLowerCase().includes(kw),
    )
  }, [jobs, jobSearch])

  function selectJob(job: Job) {
    setSelectedJob(job)
    setJobSearchOpen(false)
    setJobSearch("")
    setFormData((prev) => ({
      ...prev,
      targetRole: job.title,
      jobText: job.raw_text || job.description || "",
    }))
  }

  function clearSelectedJob() {
    setSelectedJob(null)
    setFormData((prev) => ({
      ...prev,
      targetRole: "",
      jobText: "",
    }))
  }

  // File upload handler
  const onFileDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return

    setUploading(true)
    setUploadError("")
    setMessage("")

    try {
      const text = await parseResumeFile(file)
      if (!text || text.length < 10) {
        setUploadError("文件内容为空或过短，请检查文件后重试。")
        return
      }
      setUploadedFileName(file.name)
      setFormData((prev) => ({ ...prev, resumeText: text }))
      setMessage(`已成功解析「${file.name}」，简历文本已自动填充。`)
    } catch (err) {
      const msg = (err as Error).message
      if (msg === SCANNED_PDF_MESSAGE) {
        setUploadError(msg)
      } else {
        setUploadError(msg || "文件解析失败，请尝试复制简历文本粘贴到输入框。")
      }
    } finally {
      setUploading(false)
    }
  }, [])

  async function handleAnalyze() {
    if (!canAnalyze) return
    setAnalyzing(true)
    setError("")
    setMessage("")
    try {
      const resume = await createResumeAction({
        file_name: uploadedFileName || `${formData.targetRole || "目标岗位"}-文本简历.txt`,
        file_type: uploadedFileName ? (uploadedFileName.endsWith(".pdf") ? "pdf" : "docx") : "text",
        raw_text: formData.resumeText,
        is_primary: true,
      })
      const analysis = await runAnalysisAction(formData, {
        jobId: selectedJob?.id || null,
        resumeId: resume?.id || null,
      })
      setResult(analysis)
      setMessage("分析已完成，并保存到机构历史记录。")
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setAnalyzing(false)
    }
  }

  function update(field: keyof FormData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  function reset() {
    setFormData(initialForm)
    setResult(null)
    setUploadedFileName("")
    setSelectedJob(null)
    setUploadError("")
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Analysis Workspace</p>
            <h1 className="mt-2 text-2xl font-bold text-foreground">简历分析工作台</h1>
            <p className="mt-1 text-sm text-muted-foreground">选择岗位 + 导入简历，AI 多维度分析匹配度并给出优化方向。</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {["选择岗位", "导入简历", "AI 分析优化"].map((label) => (
              <span key={label} className="rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-bold text-muted-foreground">
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {message && <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-bold text-emerald-600 dark:text-emerald-400">{message}</div>}
      {error && <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-bold text-destructive">{error}</div>}

      {/* Step 1: Job Selection */}
      <section className="mb-6 rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <div className="grid size-7 place-items-center rounded-lg bg-primary/20 text-xs font-bold text-primary">1</div>
          <h2 className="text-lg font-bold text-foreground">选择目标岗位</h2>
          <span className="text-sm text-muted-foreground">从岗位库中选择，或手动填写</span>
        </div>

        {selectedJob ? (
          <div className="flex items-start gap-4 rounded-lg border border-primary/30 bg-primary/10 p-4">
            <Briefcase size={20} className="mt-0.5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-foreground">{selectedJob.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedJob.company} · {selectedJob.city || "不限城市"} · {selectedJob.salary || "薪资面议"} · {selectedJob.education || "学历不限"}{selectedJob.contact_phone ? ` · ${selectedJob.contact_phone}` : ""}
              </p>
              {selectedJob.keywords.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedJob.keywords.slice(0, 6).map((kw) => (
                    <span key={kw} className="rounded-full bg-primary/20 px-2.5 py-0.5 text-xs font-bold text-primary">{kw}</span>
                  ))}
                </div>
              )}
            </div>
            <button onClick={clearSelectedJob} className="shrink-0 rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive" title="清除已选岗位">
              <X size={18} />
            </button>
          </div>
        ) : (
          <div ref={jobDropdownRef} className="relative">
            <button
              onClick={() => setJobSearchOpen((prev) => !prev)}
              className="flex w-full items-center gap-3 rounded-lg border border-input bg-muted px-4 py-3 text-left text-sm font-semibold text-foreground/80 transition hover:border-primary/40 hover:bg-background"
            >
              <Search size={17} className="shrink-0 text-muted-foreground" />
              <span className="flex-1">{jobsLoading ? "加载岗位库中..." : "点击搜索并选择岗位库中的职位..."}</span>
              <ChevronDown size={17} className={`shrink-0 text-muted-foreground transition ${jobSearchOpen ? "rotate-180" : ""}`} />
            </button>

            {jobSearchOpen && (
              <div className="absolute z-30 mt-2 w-full rounded-xl border border-border bg-card shadow-xl">
                <div className="border-b border-border p-3">
                  <input
                    autoFocus
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="搜索岗位名称、公司..."
                    className="h-10 w-full rounded-lg border border-input bg-muted px-3 text-sm font-semibold outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/20"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {filteredJobs.length === 0 ? (
                    <p className="p-6 text-center text-sm text-muted-foreground">
                      {jobs.length === 0 ? "岗位库为空，请先导入岗位。" : "无匹配岗位"}
                    </p>
                  ) : (
                    filteredJobs.map((job) => (
                      <button
                        key={job.id}
                        onClick={() => selectJob(job)}
                        className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-primary/10"
                      >
                        <Briefcase size={16} className="mt-0.5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground">{job.title}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {job.company} · {job.city || "不限"} · {job.salary || "面议"}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Step 2: Resume Import */}
      <section className="mb-6 rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <div className="grid size-7 place-items-center rounded-lg bg-primary/20 text-xs font-bold text-primary">2</div>
          <h2 className="text-lg font-bold text-foreground">导入简历</h2>
          <span className="text-sm text-muted-foreground">上传文件或粘贴文本</span>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const files = Array.from(e.dataTransfer.files)
            onFileDrop(files)
          }}
          onClick={() => {
            const input = document.getElementById("resume-file-input") as HTMLInputElement
            input?.click()
          }}
          className={`grid cursor-pointer gap-4 rounded-lg border-2 border-dashed p-5 transition sm:grid-cols-[auto_1fr] sm:items-center ${
            uploadError ? "border-destructive/40 bg-destructive/10" : uploading ? "border-primary/40 bg-primary/10" : "border-border bg-secondary hover:border-primary/40 hover:bg-background"
          }`}
        >
          <div className={`grid size-14 place-items-center rounded-lg shadow-sm ${uploading ? "bg-primary/20 text-primary" : "bg-card text-primary"}`}>
            {uploading ? <Loader2 size={28} className="animate-spin" /> : <UploadCloud size={28} />}
          </div>
          <div className="min-w-0">
            {uploading ? (
              <p className="text-base font-bold text-primary">正在解析文件...</p>
            ) : uploadedFileName ? (
              <>
                <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">已上传：{uploadedFileName}</p>
                <p className="mt-1 text-sm text-muted-foreground">拖拽新文件或点击替换，支持 .docx 和可选中文字的 .pdf。</p>
              </>
            ) : (
              <>
                <p className="text-base font-bold text-foreground">拖拽 Word/PDF 简历到这里，或点击上传</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  支持 .docx 和可选中文字的 .pdf。解析成功后会自动填充到下方简历文本区。
                </p>
              </>
            )}
          </div>
        </div>
        {uploadError && (
          <p className="mt-2 text-sm font-bold text-destructive">{uploadError}</p>
        )}
        <input
          id="resume-file-input"
          type="file"
          accept=".docx,.pdf"
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || [])
            onFileDrop(files)
            e.target.value = ""
          }}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[440px_1fr] lg:items-start">
        {/* Input form */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold text-foreground">求职信息</h2>
          <div className="mt-4 grid gap-4">
            <label className="grid gap-2">
              <span className="text-sm font-bold text-foreground/80">求职身份</span>
              <input
                value={formData.identity}
                onChange={(e) => update("identity", e.target.value)}
                placeholder="应届生 / 1-3年经验 / ..."
                className="h-11 rounded-lg border border-input bg-muted px-4 text-sm font-semibold outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/20"
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-bold text-foreground/80">
                目标岗位 *
                {selectedJob && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary"><CheckCircle2 size={12} />已从岗位库选择</span>}
              </span>
              <input
                value={formData.targetRole}
                onChange={(e) => update("targetRole", e.target.value)}
                placeholder="如：AI 产品经理"
                className="h-11 rounded-lg border border-input bg-muted px-4 text-sm font-semibold outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/20"
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label className="grid gap-2">
                <span className="text-sm font-bold text-foreground/80">目标城市</span>
                <input
                  value={formData.targetCity}
                  onChange={(e) => update("targetCity", e.target.value)}
                  placeholder="如：上海"
                  className="h-11 rounded-lg border border-input bg-muted px-4 text-sm font-semibold outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/20"
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-foreground/80">期望薪资</span>
                <input
                  value={formData.expectedSalary}
                  onChange={(e) => update("expectedSalary", e.target.value)}
                  placeholder="如：15k-25k"
                  className="h-11 rounded-lg border border-input bg-muted px-4 text-sm font-semibold outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/20"
                />
              </label>
            </div>
            <label className="grid gap-2">
              <span className="text-sm font-bold text-foreground/80">
                简历文本 *
                {uploadedFileName && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-600 dark:text-emerald-400"><CheckCircle2 size={12} />已从文件导入</span>}
              </span>
              <textarea
                value={formData.resumeText}
                onChange={(e) => update("resumeText", e.target.value)}
                placeholder="粘贴简历文本，或上传文件自动填充..."
                className="min-h-40 w-full rounded-lg border border-input bg-muted px-4 py-3 text-sm outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/20"
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-bold text-foreground/80">
                岗位描述 (JD) *
                {selectedJob && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary"><CheckCircle2 size={12} />已自动填充</span>}
              </span>
              <textarea
                value={formData.jobText}
                onChange={(e) => update("jobText", e.target.value)}
                placeholder="选择岗位库中的职位自动填充，或手动粘贴招聘描述..."
                className="min-h-40 w-full rounded-lg border border-input bg-muted px-4 py-3 text-sm outline-none transition focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/20"
              />
            </label>
            <div className="flex gap-3">
              <button
                onClick={handleAnalyze}
                disabled={!canAnalyze || analyzing}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-foreground px-4 py-3 text-sm font-bold text-background shadow-lg shadow-foreground/15 transition hover:bg-foreground/90 disabled:opacity-40"
              >
                {analyzing ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    分析中...
                  </>
                ) : (
                  <>
                    <Sparkles size={17} />
                    开始分析
                  </>
                )}
              </button>
              <button
                onClick={reset}
                disabled={analyzing}
                className="rounded-lg border border-input bg-card px-4 py-3 text-sm font-bold text-foreground/80 transition hover:bg-secondary disabled:opacity-40"
              >
                重置
              </button>
            </div>
          </div>
        </div>

        {/* Result panel */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold text-foreground">分析结果</h2>
          {analyzing ? (
            <div className="mt-8 flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Loader2 size={40} className="animate-spin" />
              <p className="mt-4 text-sm font-bold">AI 正在分析中...</p>
            </div>
          ) : result ? (
            <div className="mt-4 grid gap-6">
              {/* Overall score */}
              <div className="grid place-items-center rounded-xl bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-800 p-6 text-white">
                <span className="text-5xl font-bold">{result.overallScore}</span>
                <span className="mt-2 text-sm font-bold text-cyan-100">综合匹配分</span>
              </div>

              {/* Score breakdown */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["角色匹配", result.roleFitScore],
                  ["关键词覆盖", result.keywordCoverageScore],
                  ["技能覆盖", result.skillCoverageScore],
                  ["项目质量", result.projectQualityScore],
                  ["表达得分", result.expressionScore],
                  ["成果得分", result.outcomeScore],
                ].map(([label, score]) => (
                  <div key={label} className="rounded-lg border border-border bg-secondary p-3">
                    <p className="text-xs font-bold text-muted-foreground">{label}</p>
                    <p className="mt-1 text-2xl font-bold text-foreground">{score}</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${score}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Keywords */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-bold text-foreground/80">已匹配关键词</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.matchedKeywords.map((kw) => (
                      <span key={kw} className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">{kw}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground/80">缺失关键词</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.missingKeywords.map((kw) => (
                      <span key={kw} className="rounded-full bg-destructive/10 px-3 py-1 text-xs font-bold text-destructive">{kw}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Optimization suggestions */}
              <div>
                <h3 className="text-sm font-bold text-foreground/80">优化建议</h3>
                <ul className="mt-2 space-y-2">
                  {result.suggestions.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
                      <PenLine size={15} className="mt-0.5 shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Interview questions */}
              <div>
                <h3 className="text-sm font-bold text-foreground/80">面试可能问到</h3>
                <ul className="mt-2 space-y-2">
                  {result.interviewQuestions.map((q, i) => (
                    <li key={i} className="flex items-start gap-2 rounded-lg bg-secondary px-3 py-2 text-sm text-foreground/70">
                      <span className="grid size-5 shrink-0 place-items-center rounded bg-muted text-xs font-bold text-muted-foreground">
                        {i + 1}
                      </span>
                      {q}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Optimized resume */}
              <div>
                <h3 className="text-sm font-bold text-foreground/80">优化后简历文本</h3>
                <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-input bg-secondary p-4 text-sm leading-7 text-foreground/70">
                  {result.optimizedResume}
                </pre>
              </div>
            </div>
          ) : (
            <div className="mt-8 rounded-lg border border-dashed border-border bg-secondary p-8 text-center">
              <FileText size={40} className="mx-auto text-muted-foreground/40" />
              <p className="mt-4 text-sm text-muted-foreground">
                按步骤操作：① 从岗位库选择目标岗位 → ② 上传简历文件或粘贴文本 → ③ 点击「开始分析」，AI 将多维度评估匹配度并给出优化方向。
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
