import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, ExternalLink } from 'lucide-react'
import { JOB_STATUS_OPTIONS } from '../utils/jobStorage'
import { fetchJobs, updateJob } from '../lib/api/jobs'
import { useToast } from '../contexts/ToastContext'
import OnboardingGuide from '../components/OnboardingGuide'
import PageLoader from '../components/PageLoader'

export default function ApplicationBoardPage() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const { addToast } = useToast()

  useEffect(() => {
    async function load() { try { setJobs(await fetchJobs()) } catch (err) { console.error(err); addToast('加载失败，请刷新重试', 'error') } finally { setLoading(false) } }
    load()
  }, [])

  const grouped = useMemo(() => JOB_STATUS_OPTIONS.map((s) => ({ status: s, jobs: jobs.filter((j) => j.status === s) })), [jobs])

  async function handleStatusChange(id, status) {
    const now = new Date().toISOString()
    const prevJob = jobs.find((j) => j.id === id)
    const history = [...(prevJob?.status_history || [])]
    if (!history.length || history[history.length - 1].status !== status) {
      history.push({ status, time: now })
    }
    try {
      const u = await updateJob(id, { status, status_history: history })
      setJobs((prev) => prev.map((j) => (j.id === id ? { ...u, status_history: history } : j)))
    } catch (err) {
      console.error(err)
      addToast('状态更新失败', 'error')
      setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status, status_history: history } : j)))
    }
  }

  function formatSince(iso) {
    if (!iso) return ''
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return '刚刚'
    if (mins < 60) return `${mins} 分钟前`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours} 小时前`
    const days = Math.floor(hours / 24)
    return `${days} 天前`
  }

  function getLatestTimeline(job) {
    const history = job?.status_history || []
    return history.length ? history[history.length - 1] : null
  }

  if (loading) return <PageLoader />

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-lg border border-white/80 bg-white/85 p-6 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div><p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">Application Board</p><h1 className="mt-2 text-3xl font-black text-slate-950">投递看板</h1></div>
          <Link to="/jobs" className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950">管理岗位库<ArrowRight size={17} /></Link>
        </div>
      </div>
      {jobs.length ? (
        <section className="grid gap-4 xl:grid-cols-5">
          {grouped.map((g) => (
            <div key={g.status} className="min-h-64 rounded-lg border border-white/80 bg-white/80 p-4 shadow-lg shadow-slate-900/5 backdrop-blur">
              <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-black text-slate-950">{g.status}</h2><span className="grid size-7 place-items-center rounded-md bg-slate-100 text-sm font-black text-slate-600">{g.jobs.length}</span></div>
              <div className="grid gap-3">
                {g.jobs.length ? g.jobs.map((job) => (
                  <article key={job.id} className="rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div><h3 className="font-black leading-6 text-slate-950">{job.title}</h3><p className="mt-1 text-xs font-semibold text-slate-500">{job.company} · {job.city}</p></div>
                      <Link to={`/jobs/${job.id}`} className="grid size-8 shrink-0 place-items-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:text-blue-700" aria-label={`查看 ${job.title} 详情`}><ExternalLink size={15} /></Link>
                    </div>
                    <p className="mt-3 text-xs font-bold text-blue-700">{job.salary}</p>
                    {(() => {
                      const latest = getLatestTimeline(job)
                      return latest ? (
                        <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                          <Clock size={11} />{formatSince(latest.time)} 更新
                        </p>
                      ) : null
                    })()}
                    <select value={job.status} onChange={(e) => handleStatusChange(job.id, e.target.value)} className="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700 outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100">
                      {JOB_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
                    </select>
                  </article>
                )) : <div className="grid min-h-28 place-items-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm font-bold text-slate-400">暂无岗位</div>}
              </div>
            </div>
          ))}
        </section>
      ) : (
        <OnboardingGuide title="还没有岗位记录" description="从导入岗位开始，追踪你的投递进度" />
      )}
    </main>
  )
}
