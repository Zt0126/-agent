export default function ScoreRing({ score }) {
  return (
    <div
      className="grid size-36 shrink-0 place-items-center rounded-full shadow-2xl shadow-cyan-950/30"
      style={{
        background: `conic-gradient(#67e8f9 ${score * 3.6}deg, rgba(255,255,255,0.18) 0deg)`,
      }}
    >
      <div className="grid size-28 place-items-center rounded-full bg-slate-950/92 shadow-inner ring-1 ring-white/15">
        <span className="text-4xl font-black text-white">{score}</span>
      </div>
    </div>
  )
}
