import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { supabase } from '../lib/supabase'

export default function SettingsPage() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const { addToast } = useToast()
  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleSaveProfile(e) {
    e.preventDefault(); setSaving(true)
    const { error } = await supabase.from('profiles').update({ display_name: displayName, updated_at: new Date().toISOString() }).eq('id', user.id)
    addToast(error ? `保存失败: ${error.message}` : '保存成功', error ? 'error' : 'success')
    if (!error) refreshProfile()
    setSaving(false)
  }

  async function handleDeleteAccount() {
    if (!confirm('确定要删除你的账户吗？所有数据将被永久删除。')) return
    if (!confirm('再次确认：此操作不可恢复。')) return
    setDeleting(true)
    try {
      const { error } = await supabase.rpc('delete_user_account')
      if (error) { addToast(`删除失败: ${error.message}`, 'error'); setDeleting(false) }
      else await signOut()
    } catch (err) { addToast(`删除失败: ${err.message}`, 'error'); setDeleting(false) }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8"><h1 className="text-2xl font-black text-slate-950">个人设置</h1><p className="mt-1 text-sm text-slate-500">管理你的账户信息</p></div>
      <div className="rounded-2xl border border-white/70 bg-white/80 p-6 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
        <h2 className="mb-4 text-lg font-black text-slate-950">基本信息</h2>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div><label htmlFor="settings-email" className="mb-1.5 block text-sm font-bold text-slate-700">邮箱</label><input id="settings-email" type="email" autoComplete="email" value={user?.email || ''} disabled className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500 outline-none" /></div>
          <div><label htmlFor="settings-name" className="mb-1.5 block text-sm font-bold text-slate-700">昵称</label><input id="settings-name" type="text" autoComplete="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20" /></div>
          <div><label htmlFor="settings-role" className="mb-1.5 block text-sm font-bold text-slate-700">角色</label><input id="settings-role" type="text" autoComplete="off" value={profile?.role === 'admin' ? '管理员' : '普通用户'} disabled className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500 outline-none" /></div>
          <button type="submit" disabled={saving} className="rounded-lg bg-slate-950 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950 disabled:opacity-60">{saving ? '保存中...' : '保存修改'}</button>
        </form>
      </div>
      <div className="mt-6 rounded-2xl border border-red-100 bg-white/80 p-6 shadow-sm backdrop-blur-xl">
        <h2 className="mb-2 text-lg font-black text-red-600">危险操作</h2>
        <p className="mb-4 text-sm text-slate-500">删除账户将永久清除你的所有数据。</p>
        <button onClick={handleDeleteAccount} disabled={deleting} className="rounded-lg border border-red-200 bg-white px-6 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60">{deleting ? '删除中...' : '删除我的账户'}</button>
      </div>
    </div>
  )
}
