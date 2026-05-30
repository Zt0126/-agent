export default function StatCard({ label, value, icon: Icon, color = 'text-blue-600', bg = 'bg-blue-50' }) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white/80 p-5 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
      <div className={`mb-3 grid size-10 place-items-center rounded-lg ${bg}`}>
        <Icon size={20} className={color} />
      </div>
      <div className="text-2xl font-black text-slate-950">{value}</div>
      <div className="text-xs font-medium text-slate-500">{label}</div>
    </div>
  )
}
