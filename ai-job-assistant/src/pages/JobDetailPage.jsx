import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Heart, Link as LinkIcon, Trash2 } from 'lucide-react'
import GradientCard from '../components/GradientCard'
import EmptyState from '../components/EmptyState'
import KeywordBlock from '../components/KeywordBlock'
import ListBlock from '../components/ListBlock'
import { analyzeJob } from '../utils/jobAiMock'
import { JOB_STATUS_OPTIONS } from '../utils/jobStorage'
import { formatTime } from '../utils/format'
import { deleteJob, fetchJobById, updateJob } from '../lib/api/jobs'
import { useToast } from '../contexts/ToastContext'
import PageLoader from '../components/PageLoader'

export default function JobDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [resumeText, setResumeText] = useState('')
  const { addToast } = useToast()

  useEffect(() => {
    async function load() { try { setJob(await fetchJobById(id)) } catch (err) { console.error(err); addToast('加载失败', 'error') } finally { setLoading(false) } }
    load()
  }, [id])

  const analysis = useMemo(() => (job ? analyzeJob({ ...job, description: job.raw_text }, resumeText) : null), [job, resumeText])

  async function patchJob(patch) { if (!job) return; try { setJob(await updateJob(job.id, patch)) } catch (err) { console.error(err); addToast('更新失败', 'error') } }
  async function handleDelete() {
    if (!job) return
    if (!confirm('确定删除该岗位吗？')) return
    setDeleting(true)
    try { await deleteJob(job.id); navigate('/jobs') }
    catch (err) { console.error(err); addToast('删除失败', 'error'); setDeleting(false) }
  }

  if (loading) return <PageLoader />
  if (!job || !analysis) return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <EmptyState title="没有找到这个岗位">
        <Link to="/jobs" className="mt-5 inline-flex rounded-lg bg-slate-950 px-4 py-3 text-sm font-black text-white">返回岗位库</Link>
      </EmptyState>
    </main>
  )

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-lg border border-white/80 bg-white/85 p-6 shadow-lg shadow-slate-900/5 backdrop-blur">
        <Link to="/jobs" className="mb-4 inline-flex items-center gap-2 text-sm font-black text-slate-500 transition hover:text-slate-950"><ArrowLeft size={17} />返回岗位库</Link>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2"><h1 className="text-3xl font-black text-slate-950">{job.title}</h1><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-700">{analysis.recommendation}</span></div>
            <p className="mt-3 text-sm text-slate-500">{job.company} · {job.city} · {job.salary} · {job.degree} · {job.source}</p>
            <p className="mt-2 text-xs font-bold text-slate-400">创建于 {formatTime(job.created_at)}，更新于 {formatTime(job.updated_at)}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {job.source_url && <a href={job.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50"><LinkIcon size={17} />原始链接</a>}
            <button onClick={() => patchJob({ favorite: !job.favorite })} className="inline-flex items-center gap-2 rounded-lg border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-black text-rose-600 transition hover:bg-white"><Heart size={17} fill={job.favorite ? 'currentColor' : 'none'} />{job.favorite ? '已收藏' : '收藏'}</button>
            <button onClick={handleDelete} disabled={deleting} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"><Trash2 size={17} />{deleting ? '删除中...' : '删除'}</button>
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
        <aside className="grid gap-5">
          <section className="overflow-hidden rounded-lg border border-white/80 bg-white/85 shadow-xl shadow-blue-950/10 backdrop-blur">
            <GradientCard className="p-6 text-white"><p className="text-xs font-black uppercase tracking-[0.16em] text-cyan-100">Match Score</p><div className="mt-3 flex items-end justify-between"><span className="text-6xl font-black">{analysis.matchScore}</span><span className="rounded-full bg-white/10 px-3 py-1 text-sm font-black text-cyan-100">{job.status}</span></div></GradientCard>
            <div className="p-5">
              <label className="grid gap-2"><span className="text-sm font-black text-slate-700">投递状态</span><select value={job.status} onChange={(e) => patchJob({ status: e.target.value })} className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-black text-slate-700 outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100">{JOB_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}</select></label>
              <label className="mt-4 grid gap-2"><span className="text-sm font-black text-slate-700">匹配基准</span><textarea value={resumeText} onChange={(e) => setResumeText(e.target.value)} placeholder="粘贴简历文本..." className="h-24 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none transition focus-visible:border-blue-500" /></label>
            </div>
          </section>
          <KeywordBlock title="AI 提取关键词" keywords={analysis.extractedKeywords} tone="blue" />
          <KeywordBlock title="已匹配关键词" keywords={analysis.matchedKeywords} tone="emerald" />
          <KeywordBlock title="缺失关键词" keywords={analysis.missingKeywords} tone="amber" />
        </aside>
        <section className="grid gap-5">
          <ListBlock title="推荐理由" items={analysis.reasons} />
          <ListBlock title="简历优化建议" items={analysis.resumeSuggestions} />
          <ListBlock title="面试题" items={analysis.interviewQuestions} />
          <section className="rounded-lg border border-white/80 bg-white/85 p-5 shadow-lg shadow-slate-900/5 backdrop-blur"><h2 className="text-lg font-black text-slate-950">原始 JD</h2><pre className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-950 p-5 text-sm leading-7 text-slate-100">{job.raw_text}</pre></section>
        </section>
      </div>
    </main>
  )
}

