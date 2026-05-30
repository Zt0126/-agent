export default function CaseStudyPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-white/70 bg-white/80 p-8 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
        <h1 className="text-2xl font-black text-slate-950">案例详情</h1>
        <p className="mt-4 text-sm text-slate-500">选择一个案例查看完整分析和优化前后对比。</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-6">
            <h2 className="font-black text-slate-950">优化前</h2>
            <div className="mt-3 h-48 rounded-lg border border-dashed border-slate-300 bg-white" />
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-6">
            <h2 className="font-black text-emerald-800">优化后</h2>
            <div className="mt-3 h-48 rounded-lg border border-dashed border-emerald-300 bg-white" />
          </div>
        </div>
      </div>
    </main>
  )
}
