export default function GradientCard({ className = '', children }) {
  return (
    <div className={`bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-800 ${className}`}>
      {children}
    </div>
  )
}
