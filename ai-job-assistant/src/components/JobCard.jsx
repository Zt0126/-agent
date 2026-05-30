import { memo } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import GradientCard from './GradientCard'
import { JOB_STATUS_OPTIONS } from '../utils/jobStorage'

export default memo(function JobCard({ job, onPatch }) {
  return (
    <article className="rounded-lg border border-white/80 bg-white/85 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
      <div className="grid gap-5 lg:grid-cols-[1fr_160px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/jobs/${job.id}`} className="text-xl font-black text-slate-950 transition hover:text-blue-700">{job.title}</Link>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">{job.status}</span>
            {job.favorite && <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-black text-rose-600">已收藏</span>}
          </div>
          <p className="mt-2 text-sm text-slate-500">{job.company} · {job.city} · {job.salary} · {job.degree} · {job.source}</p>
          <p className="mt-3 line-clamp-2 text-sm leading-7 text-slate-600">{job.raw_text}</p>
          <div className="mt-4 flex flex-wrap gap-2">{job.analysis.extractedKeywords.slice(0, 6).map((kw) => (<span key={kw} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-700">{kw}</span>))}</div>
        </div>
        <div className="grid gap-3">
          <GradientCard className="grid place-items-center rounded-lg p-4 text-white"><span className="text-4xl font-black">{job.analysis.matchScore}</span><span className="mt-1 text-xs font-bold text-cyan-100">匹配度</span></GradientCard>
          <button onClick={() => onPatch(job.id, { favorite: !job.favorite })} className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm font-black text-rose-600 transition hover:bg-white" aria-label={job.favorite ? '取消收藏' : '收藏'}><Heart size={16} fill={job.favorite ? 'currentColor' : 'none'} />{job.favorite ? '取消收藏' : '收藏'}</button>
          <select value={job.status} onChange={(e) => onPatch(job.id, { status: e.target.value })} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-black text-slate-700 outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100">{JOB_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}</select>
        </div>
      </div>
    </article>
  )
})
