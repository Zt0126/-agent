export default function PageHeader({ title, subtitle, badges }) {
  return (
    <div className="mb-6 overflow-hidden rounded-lg border border-white/80 bg-white/80 p-6 shadow-lg shadow-slate-900/5 backdrop-blur">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          {badges?.label && (
            <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">{badges.label}</p>
          )}
          <h1 className={badges?.label ? 'mt-2 text-3xl font-black text-slate-950' : 'text-3xl font-black text-slate-950'}>
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {badges?.items && (
          <div className="flex flex-wrap gap-2">
            {badges.items.map((item) => (
              <span key={item} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-600">
                {item}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
