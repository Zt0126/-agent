import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, ExternalLink, Search, SlidersHorizontal, Sparkles } from 'lucide-react'
import { analyzeJob } from '../utils/jobAiMock'
import { fetchJobs, updateJob } from '../lib/api/jobs'
import { exportJobsToCsv } from '../utils/exportJobsCsv'
import { useToast } from '../contexts/ToastContext'
import EmptyState from '../components/EmptyState'
import JobCard from '../components/JobCard'
import PageLoader from '../components/PageLoader'

const defaultFilters = { keyword: '', city: '', salary: '', degree: '', source: '', match: '' }

const EDUCATION_LEVELS = ['不限', '高中', '中专/技校', '大专', '本科', '硕士', '博士']
const JOB_SOURCES = ['BOSS直聘', '国聘', '前程无忧', '猎聘', '拉勾', '智联招聘', 'LinkedIn', '实习僧', '校园招聘', '内推', '企业官网', '其他']

function mergeOptions(standard, dynamic) {
  const standardLower = standard.map((s) => s.toLowerCase())
  const extras = dynamic.filter((v) => !standardLower.includes(v.toLowerCase())).sort()
  return [...standard, ...extras]
}

export default function JobsPage() {
  const [jobs, setJobs] = useState([])
  const [resumeText, setResumeText] = useState('')
  const [debouncedResumeText, setDebouncedResumeText] = useState('')
  const debounceRef = useRef(null)
  const [filters, setFilters] = useState(defaultFilters)
  const [loading, setLoading] = useState(true)
  const { addToast } = useToast()

  useEffect(() => { loadJobs() }, [])

  function handleResumeTextChange(value) {
    setResumeText(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setDebouncedResumeText(value), 300)
  }

  async function loadJobs() {
    try { setJobs(await fetchJobs()) }
    catch (err) { console.error(err); addToast('加载岗位失败，请刷新重试', 'error') }
    finally { setLoading(false) }
  }

  const enrichedJobs = useMemo(() => jobs.map((job) => ({ ...job, analysis: analyzeJob({ ...job, description: job.raw_text }, debouncedResumeText) })), [jobs, debouncedResumeText])
  const filterOptions = useMemo(() => ({ cities: unique(jobs, 'city'), degrees: mergeOptions(EDUCATION_LEVELS, unique(jobs, 'degree')), sources: mergeOptions(JOB_SOURCES, unique(jobs, 'source')) }), [jobs])

  const visibleJobs = useMemo(() => enrichedJobs.filter((job) => {
    const k = filters.keyword.trim().toLowerCase()
    const h = `${job.title} ${job.company} ${job.raw_text || ''}`.toLowerCase()
    return (!k || h.includes(k)) && (!filters.city || job.city === filters.city) && (!filters.degree || job.degree === filters.degree) && (!filters.source || job.source === filters.source) && (!filters.salary || parseSalary(job.salary) >= Number(filters.salary)) && (!filters.match || job.analysis.matchScore >= Number(filters.match))
  }), [enrichedJobs, filters])

  async function patchJob(id, patch) {
    try { const u = await updateJob(id, patch); setJobs((prev) => prev.map((j) => (j.id === id ? u : j))) }
    catch (err) { console.error(err); addToast('操作失败', 'error') }
  }

  if (loading) return <PageLoader />

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-lg border border-white/80 bg-white/85 p-6 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div><p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">Job Library</p><h1 className="mt-2 text-3xl font-black text-slate-950">岗位库</h1></div>
          <Link to="/jobs/import" className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950">导入新岗位<ExternalLink size={17} /></Link>
        </div>
      </div>
      <section className="mb-6 rounded-lg border border-white/80 bg-white/85 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mb-4 flex items-center gap-2"><Sparkles size={18} className="text-blue-600" /><h2 className="text-lg font-black text-slate-950">简历匹配基准</h2></div>
        <textarea value={resumeText} onChange={(e) => handleResumeTextChange(e.target.value)} placeholder="粘贴你的简历文本..." className="min-h-32 w-full rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-100" />
      </section>
      <section className="mb-6 rounded-lg border border-white/80 bg-white/85 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mb-4 flex items-center gap-2"><SlidersHorizontal size={18} className="text-cyan-600" /><h2 className="text-lg font-black text-slate-950">筛选岗位</h2></div>
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <label className="grid gap-2 md:col-span-2 xl:col-span-2"><span className="text-sm font-black text-slate-700">关键词</span><div className="relative"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={filters.keyword} onChange={(e) => setFilters((f) => ({ ...f, keyword: e.target.value }))} placeholder="岗位/公司/JD" className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm font-semibold outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100" /></div></label>
          <SelectF label="城市" value={filters.city} onChange={(v) => setFilters((f) => ({ ...f, city: v }))} options={filterOptions.cities} />
          <SelectF label="学历" value={filters.degree} onChange={(v) => setFilters((f) => ({ ...f, degree: v }))} options={filterOptions.degrees} />
          <SelectF label="来源" value={filters.source} onChange={(v) => setFilters((f) => ({ ...f, source: v }))} options={filterOptions.sources} />
          <label className="grid gap-2"><span className="text-sm font-black text-slate-700">薪资</span><select value={filters.salary} onChange={(e) => setFilters((f) => ({ ...f, salary: e.target.value }))} className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100"><option value="">不限</option><option value="8">8k+</option><option value="12">12k+</option><option value="15">15k+</option><option value="20">20k+</option></select></label>
          <label className="grid gap-2"><span className="text-sm font-black text-slate-700">匹配度</span><select value={filters.match} onChange={(e) => setFilters((f) => ({ ...f, match: e.target.value }))} className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100"><option value="">不限</option><option value="60">60+</option><option value="75">75+</option><option value="85">85+</option></select></label>
        </div>
      </section>
      <section className="grid gap-4">
        <div className="flex items-center justify-between gap-4"><p className="text-sm font-black text-slate-600">共 {visibleJobs.length} / {jobs.length} 个岗位</p><div className="flex gap-2"><button onClick={() => exportJobsToCsv(visibleJobs)} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-black text-blue-700 transition hover:bg-blue-100"><Download size={15} />导出 CSV</button><button onClick={() => setFilters(defaultFilters)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-600 transition hover:bg-slate-50">清空筛选</button></div></div>
        {visibleJobs.length ? visibleJobs.map((job) => (
          <JobCard key={job.id} job={job} onPatch={patchJob} />
        )) : (
          <EmptyState title="没有符合条件的岗位" subtitle="调整筛选条件或先导入岗位。" />
        )}
      </section>
    </main>
  )
}

function SelectF({ label, value, onChange, options }) {
  return <label className="grid gap-2"><span className="text-sm font-black text-slate-700">{label}</span><select value={value} onChange={(e) => onChange(e.target.value)} className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100"><option value="">不限</option>{options.map((o) => (<option key={o} value={o}>{o}</option>))}</select></label>
}

function unique(arr, field) { return Array.from(new Set(arr.map((j) => j[field]).filter(Boolean))).sort() }
function parseSalary(v) { const t = String(v ?? '').toLowerCase(); const n = t.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? []; return n.length ? (t.includes('万') && !t.includes('k') ? Math.max(...n) * 10 : Math.max(...n)) : 0 }
