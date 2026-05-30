import { useEffect, useState } from 'react'
import { fetchAllUsers, fetchUserStats } from '../../lib/api/admin'
import { useToast } from '../../contexts/ToastContext'
import PageHeader from '../../components/PageHeader'
import Spinner from '../../components/Spinner'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [stats, setStats] = useState({})
  const { addToast } = useToast()

  useEffect(() => {
    async function load() { try { setUsers(await fetchAllUsers()) } catch (err) { console.error(err); addToast('加载用户列表失败', 'error') } finally { setLoading(false) } }
    load()
  }, [])

  async function toggle(id) {
    if (expanded === id) { setExpanded(null); return }
    setExpanded(id)
    if (!stats[id]) {
      try {
        const s = await fetchUserStats(id)
        setStats((prev) => ({ ...prev, [id]: s }))
      } catch (err) { console.error(err); addToast('加载用户数据失败', 'error') }
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title="用户管理" subtitle="查看所有注册用户及其使用情况" />
      {loading ? (
        <div className="flex items-center justify-center py-20"><Spinner /></div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/70 bg-white/80 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-slate-100"><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">用户</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">角色</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">注册时间</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">操作</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <>
                    <tr key={u.id} className="border-b border-slate-50 transition hover:bg-slate-50/50">
                      <td className="px-6 py-4"><span className="font-bold text-slate-900">{u.display_name || '未设置'}</span><span className="ml-2 text-xs text-slate-400">{u.email}</span></td>
                      <td className="px-6 py-4"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${u.role === 'admin' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-600'}`}>{u.role === 'admin' ? '管理员' : '普通用户'}</span></td>
                      <td className="px-6 py-4 text-slate-500">{new Date(u.created_at).toLocaleDateString('zh-CN')}</td>
                      <td className="px-6 py-4"><button onClick={() => toggle(u.id)} className="text-xs font-bold text-blue-600 hover:underline">{expanded === u.id ? '收起' : '查看使用数据'}</button></td>
                    </tr>
                    {expanded === u.id && (
                      <tr key={`${u.id}-s`}><td colSpan={4} className="bg-slate-50/70 px-6 py-4">
                        {stats[u.id] ? (
                          <div className="grid grid-cols-4 gap-4">{[
                            ['简历', stats[u.id].resumeCount], ['岗位', stats[u.id].jobCount], ['分析', stats[u.id].analysisCount], ['导出', stats[u.id].exportCount],
                          ].map(([l, v]) => (<div key={l} className="rounded-lg border border-slate-200 bg-white p-3 text-center"><div className="text-lg font-black text-slate-950">{v}</div><div className="text-xs text-slate-500">{l}</div></div>))}</div>
                        ) : <div className="flex items-center gap-2 text-sm text-slate-400"><Spinner size={4} />加载中...</div>}
                      </td></tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
            {users.length === 0 && <div className="px-6 py-12 text-center text-sm text-slate-400">暂无用户</div>}
          </div>
        </div>
      )}
    </div>
  )
}
