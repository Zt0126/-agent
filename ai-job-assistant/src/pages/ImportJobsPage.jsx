import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileSpreadsheet, ShieldCheck, WandSparkles } from 'lucide-react'
import { parseJobText } from '../utils/jobAiMock'
import { normalizeJob, parseCsv } from '../utils/jobStorage'
import { createJob, upsertJobs } from '../lib/api/jobs'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

const sampleText = `岗位名称：AI 产品助理\n公司名称：星河智能科技\n工作城市：上海\n薪资：10k-15k\n学历要求：本科\n来源：公开招聘页\n\n岗位职责：\n1. 协助产品经理整理 AIGC 工具需求。\n2. 跟进用户反馈，使用 Excel/SQL 做基础数据分析。\n\n任职要求：\n熟悉大模型产品、Prompt 设计，有校园项目或实习经历优先。`

export default function ImportJobsPage() {
  const { user } = useAuth()
  const { addToast } = useToast()
  const [rawText, setRawText] = useState('')
  const [manualJob, setManualJob] = useState(null)
  const [csvText, setCsvText] = useState('')
  const [csvJobs, setCsvJobs] = useState([])
  const [importing, setImporting] = useState(false)

  const previewJobs = useMemo(() => [manualJob, ...csvJobs].filter(Boolean).map(normalizeJob), [manualJob, csvJobs])

  function parseManualText(text = rawText) {
    if (!text.trim()) return
    setManualJob(normalizeJob(parseJobText(text)))
    addToast('已从粘贴文本中提取结构化字段。', 'success')
  }

  async function importManualJob() {
    if (!manualJob || !user) return
    setImporting(true)
    try {
      await createJob({ user_id: user.id, title: manualJob.title, company: manualJob.company, city: manualJob.city, salary: manualJob.salary, degree: manualJob.degree, source: manualJob.source, source_url: manualJob.url, raw_text: manualJob.rawText, keywords: [], status: '未投递' })
      setManualJob(null); setRawText('')
      addToast('导入完成：新增 1 个岗位。', 'success')
    } catch (err) { addToast(`导入失败: ${err.message}`, 'error') }
    finally { setImporting(false) }
  }

  function parseCsvText(text = csvText) {
    const nextJobs = parseCsv(text)
    setCsvJobs(nextJobs)
    addToast(nextJobs.length ? `已解析 ${nextJobs.length} 条 CSV 岗位。` : '没有解析到有效 CSV 数据。', nextJobs.length ? 'success' : 'error')
  }

  async function importCsvJobs() {
    if (!csvJobs.length || !user) return
    setImporting(true)
    try {
      const result = await upsertJobs(csvJobs.map((job) => ({
        user_id: user.id, title: job.title, company: job.company, city: job.city,
        salary: job.salary, degree: job.degree, source: job.source,
        source_url: job.url, raw_text: job.rawText, keywords: [], status: '未投递',
      })))
      setCsvJobs([]); setCsvText('')
      addToast(`CSV 导入完成：新增 ${result.added} 个，更新 ${result.duplicated} 个。`, 'success')
    } catch (err) { addToast(`导入失败: ${err.message}`, 'error') }
    finally { setImporting(false) }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => { const text = String(reader.result ?? ''); setCsvText(text); parseCsvText(text) }
    reader.readAsText(file)
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-lg border border-white/80 bg-white/85 p-6 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div><p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">Import Jobs</p><h1 className="mt-2 text-3xl font-black text-slate-950">导入岗位数据</h1></div>
          <Link to="/jobs" className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 shadow-sm transition hover:bg-slate-50">返回岗位库</Link>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_420px] lg:items-start">
        <div className="grid gap-6">
          <section className="rounded-lg border border-white/80 bg-white/85 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2"><WandSparkles size={18} className="text-blue-600" /><h2 className="text-lg font-black text-slate-950">手动粘贴招聘信息</h2></div>
              <button type="button" onClick={() => { setRawText(sampleText); parseManualText(sampleText) }} className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-black text-blue-700 transition hover:bg-white">填充示例</button>
            </div>
            <textarea value={rawText} onChange={(e) => setRawText(e.target.value)} placeholder="粘贴公开招聘信息原文..." className="min-h-72 w-full rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-100" />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => parseManualText()} disabled={!rawText.trim()} className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50 disabled:opacity-40">解析文本</button>
              <button type="button" onClick={importManualJob} disabled={!manualJob || importing} className="rounded-lg bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950 disabled:opacity-40">{importing ? '导入中...' : '导入岗位库'}</button>
            </div>
          </section>
          <section className="rounded-lg border border-white/80 bg-white/85 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
            <div className="mb-4 flex items-center gap-2"><FileSpreadsheet size={18} className="text-emerald-600" /><h2 className="text-lg font-black text-slate-950">CSV 导入</h2></div>
            <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700" />
            <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="也可以直接粘贴 CSV 文本..." className="mt-4 min-h-48 w-full rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-100" />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => parseCsvText()} disabled={!csvText.trim()} className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50 disabled:opacity-40">解析 CSV</button>
              <button type="button" onClick={importCsvJobs} disabled={!csvJobs.length || importing} className="rounded-lg bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950 disabled:opacity-40">{importing ? '导入中...' : '批量导入'}</button>
            </div>
          </section>
          <section className="rounded-lg border border-cyan-100 bg-cyan-50/70 p-5"><div className="flex items-start gap-3"><ShieldCheck size={20} className="mt-0.5 shrink-0 text-cyan-700" /><div><h2 className="font-black text-cyan-950">公开页面解析接口预留</h2><p className="mt-2 text-sm leading-7 text-cyan-800">后续可新增合规抓取服务。</p></div></div></section>
        </div>
        <aside className="rounded-lg border border-white/80 bg-white/85 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
          <h2 className="text-lg font-black text-slate-950">解析预览</h2>
          <div className="mt-4 grid gap-3">
            {previewJobs.length ? previewJobs.slice(0, 6).map((job) => (
              <article key={`${job.company}-${job.title}-${job.city}`} className="rounded-lg border border-slate-200 bg-slate-50/80 p-4">
                <h3 className="font-black text-slate-950">{job.title}</h3>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">{['公司','城市','薪资','学历','来源','状态'].map((l,i) => (<div key={l}><dt className="text-xs font-black text-slate-400">{l}</dt><dd className="mt-1 font-bold text-slate-700">{[job.company,job.city,job.salary,job.degree,job.source,job.status][i] || '未识别'}</dd></div>))}</dl>
              </article>
            )) : <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-400">解析后会在这里展示结构化字段。</p>}
          </div>
        </aside>
      </div>
    </main>
  )
}
