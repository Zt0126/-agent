import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import PageLoader from '../components/PageLoader'

export default function RegisterPage() {
  const { user, loading, signUp } = useAuth()
  const navigate = useNavigate()
  const { addToast } = useToast()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner />
    </div>
  )

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    if (password.length < 6) { addToast('密码至少 6 位字符', 'error'); return }
    setSubmitting(true)
    const { error: signUpError } = await signUp(email, password, displayName)
    if (signUpError) { addToast(signUpError.message, 'error'); setSubmitting(false) }
    else { navigate('/dashboard') }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-700 text-lg font-black text-white shadow-lg shadow-blue-950/20">JR</span>
          </Link>
          <h1 className="mt-4 text-2xl font-black text-slate-950">创建账户</h1>
          <p className="mt-1 text-sm text-slate-500">开启你的智能求职之旅</p>
        </div>
        <form onSubmit={handleSubmit} className="rounded-2xl border border-white/70 bg-white/80 p-8 shadow-xl shadow-slate-900/5 backdrop-blur-xl">
          <label htmlFor="register-name" className="mb-2 block text-sm font-bold text-slate-700">昵称</label>
          <input id="register-name" type="text" required autoComplete="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="你的名字" className="mb-4 w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20" />
          <label htmlFor="register-email" className="mb-2 block text-sm font-bold text-slate-700">邮箱</label>
          <input id="register-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mb-4 w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20" />
          <label htmlFor="register-password" className="mb-2 block text-sm font-bold text-slate-700">密码</label>
          <input id="register-password" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="至少 6 位字符" className="mb-6 w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20" />
          <button type="submit" disabled={submitting} className="w-full rounded-lg bg-slate-950 py-2.5 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950 disabled:opacity-60">
            {submitting ? '注册中...' : '注册'}
          </button>
          <p className="mt-4 text-center text-sm text-slate-500">已有账户？ <Link to="/login" className="font-bold text-blue-700 hover:underline">立即登录</Link></p>
        </form>
      </div>
    </div>
  )
}
