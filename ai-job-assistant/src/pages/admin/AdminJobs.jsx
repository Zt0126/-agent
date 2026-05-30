import { useEffect, useState } from 'react'
import { fetchAllJobs } from '../../lib/api/admin'
import { useToast } from '../../contexts/ToastContext'
import { JOB_STATUS_COLORS } from '../../utils/jobStorage'
import PageHeader from '../../components/PageHeader'
import Spinner from '../../components/Spinner'

export default function AdminJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const { addToast } = useToast()

  useEffect(() => {
    async function load() { try { setJobs(await fetchAllJobs()) } catch (err) { console.error(err); addToast('加载岗位记录失败', 'error') } finally { setLoading(false) } }
    load()
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title="岗位记录" subtitle="查看所有用户导入的岗位数据" />
      {loading ? (
        <div className="flex items-center justify-center py-20"><Spinner /></div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/70 bg-white/80 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-slate-100"><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">岗位</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">公司</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">城市</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">薪资</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">状态</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">用户</th><th className="px-6 py-4 text-xs font-black uppercase tracking-wider text-slate-500">时间</th></tr></thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id} className="border-b border-slate-50 transition hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-bold text-slate-900">{j.title}</td>
                    <td className="px-6 py-4 text-slate-600">{j.company}</td>
                    <td className="px-6 py-4 text-slate-500">{j.city}</td>
                    <td className="px-6 py-4 text-slate-500">{j.salary}</td>
                    <td className="px-6 py-4"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${JOB_STATUS_COLORS[j.status] || 'bg-slate-100 text-slate-600'}`}>{j.status}</span></td>
                    <td className="px-6 py-4 text-slate-500">{j.profiles?.display_name || j.profiles?.email || '未知'}</td>
                    <td className="px-6 py-4 text-slate-500">{new Date(j.created_at).toLocaleDateString('zh-CN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {jobs.length === 0 && <div className="px-6 py-12 text-center text-sm text-slate-400">暂无岗位记录</div>}
          </div>
        </div>
      )}
    </div>
  )
}
