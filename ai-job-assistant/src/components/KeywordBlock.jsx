const toneColors = {
  matched: 'border border-emerald-100 bg-emerald-50 text-emerald-700',
  missing: 'border border-amber-100 bg-amber-50 text-amber-700',
  emerald: 'border border-emerald-100 bg-emerald-50 text-emerald-700',
  amber: 'border border-amber-100 bg-amber-50 text-amber-700',
  blue: 'border border-blue-100 bg-blue-50 text-blue-700',
}

const iconColors = { matched: 'text-emerald-600', missing: 'text-amber-600', emerald: 'text-emerald-600', amber: 'text-amber-600', blue: 'text-blue-600' }

export default function KeywordBlock({ title, keywords = [], tone, icon: Icon }) {
  const colorClasses = toneColors[tone] || toneColors.blue
  const iconColor = iconColors[tone] || iconColors.blue

  return (
    <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
      <div className="mb-4 flex items-center gap-2">
        {Icon && <Icon className={iconColor} size={19} />}
        <h3 className="text-lg font-black text-slate-950">{title}</h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {keywords.length ? (
          keywords.map((keyword) => (
            <span key={keyword} className={`rounded-full px-3 py-1.5 text-xs font-black ${colorClasses}`}>
              {keyword}
            </span>
          ))
        ) : (
          <span className="text-sm font-medium text-slate-400">暂无明显关键词</span>
        )}
      </div>
    </section>
  )
}
