import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import PageLoader from '../components/PageLoader'

export default function LoginPage() {
  const { user, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { addToast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from || '/dashboard'

  if (loading) {
    return <PageLoader className="min-h-screen" />
  }

  if (user) return <Navigate to={from} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    const { error: signInError } = await signIn(email, password)
    if (signInError) {
      addToast(signInError.message, 'error')
      setSubmitting(false)
    } else {
      navigate(from, { replace: true })
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-700 text-lg font-black text-white shadow-lg shadow-blue-950/20">JR</span>
          </Link>
          <h1 className="mt-4 text-2xl font-black text-slate-950">欢迎回来</h1>
          <p className="mt-1 text-sm text-slate-500">登录你的 JobRadar AI 账户</p>
        </div>
        <form onSubmit={handleSubmit} className="rounded-2xl border border-white/70 bg-white/80 p-8 shadow-xl shadow-slate-900/5 backdrop-blur-xl">
          <label htmlFor="login-email" className="mb-2 block text-sm font-bold text-slate-700">邮箱</label>
          <input id="login-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mb-4 w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20" />
          <label htmlFor="login-password" className="mb-2 block text-sm font-bold text-slate-700">密码</label>
          <input id="login-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="至少 6 位字符" className="mb-6 w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20" />
          <button type="submit" disabled={submitting} className="w-full rounded-lg bg-slate-950 py-2.5 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950 disabled:opacity-60">
            {submitting ? '登录中...' : '登录'}
          </button>
          <p className="mt-4 text-center text-sm text-slate-500">还没有账户？ <Link to="/register" className="font-bold text-blue-700 hover:underline">立即注册</Link></p>
        </form>
      </div>
    </div>
  )
}
