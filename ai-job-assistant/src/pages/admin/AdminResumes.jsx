import { useEffect, useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { fetchAllResumes } from '../../lib/api/admin'
import { useToast } from '../../contexts/ToastContext'
import PageHeader from '../../components/PageHeader'
import Spinner from '../../components/Spinner'

export default function AdminResumes() {
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState(null)
  const [showPrivacy, setShowPrivacy] = useState(true)
  const { addToast } = useToast()

  useEffect(() => {
    async function load() { try { setResumes(await fetchAllResumes()) } catch (err) { console.error(err); addToast('加载简历记录失败', 'error') } finally { setLoading(false) } }
    load()
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title="简历记录" subtitle="查看所有用户上传的简历" />
      {showPrivacy && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-amber-600" />
          <div className="flex-1">
            <h3 className="text-sm font-black text-amber-800">隐私提醒</h3>
            <p className="mt-1 text-sm text-amber-700">你正在以管理员身份查看用户简历内容。请仅在必要时查看，遵守数据隐私合规要求。</p>
          </div>
          <button onClick={() => setShowPrivacy(false)} className="shrink-0 text-xs font-bold text-amber-600 hover:underline">我知道了</button>
        </div>
      )}
      {loading ? (
        <div className="flex items-center justify-center py-20"><Spinner /></div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/70 bg-white/80 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-slate-100"><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">文件名</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">用户</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">上传时间</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">操作</th></tr></thead>
              <tbody>
                {resumes.map((r) => (
                  <>
                    <tr key={r.id} className="border-b border-slate-50 transition hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-bold text-slate-900">{r.file_name || r.title || '未命名'}</td>
                      <td className="px-6 py-4 text-slate-500">{r.profiles?.display_name || r.profiles?.email || '未知'}</td>
                      <td className="px-6 py-4 text-slate-500">{new Date(r.created_at).toLocaleDateString('zh-CN')}</td>
                      <td className="px-6 py-4"><button onClick={() => setExpandedId(expandedId === r.id ? null : r.id)} className="text-xs font-bold text-blue-600 hover:underline">{expandedId === r.id ? '收起正文' : '查看正文'}</button></td>
                    </tr>
                    {expandedId === r.id && (
                      <tr key={`${r.id}-t`}><td colSpan={4} className="bg-slate-50/70 px-6 py-4"><div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4"><pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-slate-700">{r.raw_text || '（无文本内容）'}</pre></div></td></tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
            {resumes.length === 0 && <div className="px-6 py-12 text-center text-sm text-slate-400">暂无简历记录</div>}
          </div>
        </div>
      )}
    </div>
  )
}
