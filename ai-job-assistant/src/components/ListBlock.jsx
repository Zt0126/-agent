export default function ListBlock({ title, items = [] }) {
  return (
    <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
      <h3 className="text-lg font-black text-slate-950">{title}</h3>
      <ol className="mt-4 grid gap-3">
        {items.length ? (
          items.map((item, index) => (
            <li key={item} className="flex gap-3 rounded-lg border border-slate-100 bg-slate-50/80 p-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-md bg-white text-sm font-black text-blue-700 shadow-sm">
                {index + 1}
              </span>
              <p className="text-sm leading-7 text-slate-600">{item}</p>
            </li>
          ))
        ) : (
          <li className="rounded-lg bg-slate-50 p-3 text-sm text-slate-400">暂无明显结论</li>
        )}
      </ol>
    </section>
  )
}
