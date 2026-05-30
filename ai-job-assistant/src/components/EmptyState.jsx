export default function EmptyState({ title, subtitle, children, className = '' }) {
  return (
    <section className={`rounded-lg border border-dashed border-blue-200 bg-white/80 p-10 text-center shadow-lg shadow-slate-900/5 backdrop-blur ${className}`}>
      {title && <h2 className="text-xl font-black text-slate-950">{title}</h2>}
      {subtitle && <p className="mt-3 text-sm leading-7 text-slate-500">{subtitle}</p>}
      {children}
    </section>
  )
}
