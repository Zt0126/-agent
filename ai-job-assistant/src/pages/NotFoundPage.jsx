import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-white/70 bg-white/80 p-12 text-center shadow-xl shadow-slate-900/5 backdrop-blur-xl">
        <div className="text-8xl font-black text-slate-200">404</div>
        <h1 className="mt-4 text-2xl font-black text-slate-950">页面未找到</h1>
        <p className="mt-2 text-sm text-slate-500">你访问的页面不存在或已被移除。</p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/" className="rounded-lg bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950">
            返回首页
          </Link>
          <Link to="/dashboard" className="rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
            进入工作台
          </Link>
        </div>
      </div>
    </main>
  )
}
