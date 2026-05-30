function SkeletonBlock({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 ${className}`} />
}

export default function AnalysisSkeleton() {
  return (
    <article className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-white/80 bg-white/80 shadow-xl shadow-blue-950/10 backdrop-blur">
        <div className="grid gap-0 lg:grid-cols-[280px_1fr]">
          <div className="flex items-center gap-5 bg-gradient-to-br from-slate-200 to-slate-300 p-5 lg:grid lg:justify-items-center">
            <div className="size-36 rounded-full bg-slate-300" />
            <div className="lg:text-center space-y-2">
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="h-7 w-32" />
              <SkeletonBlock className="h-4 w-28" />
            </div>
          </div>
          <div className="grid gap-4 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i}>
                <SkeletonBlock className="mb-2 h-3 w-32" />
                <SkeletonBlock className="h-2.5 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <section key={i} className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
            <SkeletonBlock className="mb-4 h-6 w-28" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 4 }).map((_, j) => (
                <SkeletonBlock key={j} className="h-7 w-20 rounded-full" />
              ))}
            </div>
          </section>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <section key={i} className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
            <SkeletonBlock className="mb-4 h-6 w-24" />
            {Array.from({ length: 3 }).map((_, j) => (
              <SkeletonBlock key={j} className="mb-3 h-14 w-full" />
            ))}
          </section>
        ))}
      </section>

      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <SkeletonBlock className="mb-4 h-6 w-32" />
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBlock key={i} className="mb-3 h-14 w-full" />
        ))}
      </section>

      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <SkeletonBlock className="mb-4 h-6 w-28" />
        <SkeletonBlock className="h-64 w-full" />
      </section>

      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <SkeletonBlock className="mb-4 h-6 w-28" />
        <SkeletonBlock className="h-40 w-full" />
      </section>
    </article>
  )
}
