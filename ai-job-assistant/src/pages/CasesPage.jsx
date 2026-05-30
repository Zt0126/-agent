import { Link } from 'react-router-dom'
import { showcaseCases } from '../data/cases'

export default function CasesPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-black text-slate-950">案例展示</h1>
        <p className="mt-2 text-sm text-slate-500">不同岗位的简历优化案例</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {showcaseCases.map((item) => (
          <Link key={item.id} to={`/case-study?case=${item.id}`} className="rounded-2xl border border-white/70 bg-white/80 p-6 shadow-sm shadow-slate-900/5 backdrop-blur-xl transition hover:shadow-md">
            <div className="mb-3 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 p-1 text-xs font-black text-white inline-block px-3 py-1">{item.role}</div>
            <h3 className="text-lg font-black text-slate-950">{item.title}</h3>
            <p className="mt-2 text-sm text-slate-500 line-clamp-3">{item.summary}</p>
          </Link>
        ))}
      </div>
    </main>
  )
}
