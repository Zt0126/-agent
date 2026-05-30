import { useEffect, useState } from 'react'
import { Briefcase, FileText, UserPlus, Users } from 'lucide-react'
import { fetchAllUsers, fetchTotalExports, fetchTotalJobs, fetchTotalResumes } from '../../lib/api/admin'
import { useToast } from '../../contexts/ToastContext'
import PageHeader from '../../components/PageHeader'
import Spinner from '../../components/Spinner'
import StatCard from '../../components/StatCard'

export default function AdminAnalytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const { addToast } = useToast()

  useEffect(() => {
    async function load() {
      try {
        const [users, tr, tj, te] = await Promise.all([fetchAllUsers(), fetchTotalResumes(), fetchTotalJobs(), fetchTotalExports()])
        const adminCount = users.filter((u) => u.role === 'admin').length
        const today = new Date(); today.setHours(0, 0, 0, 0)
        const newToday = users.filter((u) => new Date(u.created_at) >= today).length
        setData({ totalUsers: users.length, adminCount, newToday, totalResumes: tr, totalJobs: tj, totalExports: te, avgR: users.length ? (tr / users.length).toFixed(1) : 0, avgJ: users.length ? (tj / users.length).toFixed(1) : 0 })
      } catch (err) { console.error(err); addToast('加载数据看板失败', 'error') }
      finally { setLoading(false) }
    }
    load()
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title="数据看板" subtitle="系统整体数据分析和用户行为概览" />
      {loading ? (
        <div className="flex items-center justify-center py-20"><Spinner /></div>
      ) : data ? (
        <div className="grid gap-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="总用户数" value={data.totalUsers} icon={Users} color="text-blue-600" bg="bg-blue-50" />
            <StatCard label="今日新增" value={data.newToday} icon={UserPlus} color="text-emerald-600" bg="bg-emerald-50" />
            <StatCard label="总简历数" value={data.totalResumes} icon={FileText} color="text-violet-600" bg="bg-violet-50" />
            <StatCard label="总岗位数" value={data.totalJobs} icon={Briefcase} color="text-amber-600" bg="bg-amber-50" />
          </div>
          <div className="rounded-2xl border border-white/70 bg-white/80 p-6 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
            <h2 className="mb-4 text-lg font-black text-slate-950">系统使用摘要</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['总用户',data.totalUsers],['管理员',data.adminCount],['总简历',data.totalResumes],['总岗位',data.totalJobs],
                ['总导出',data.totalExports],['人均简历',data.avgR],['人均岗位',data.avgJ],['今日新增',data.newToday],
              ].map(([l,v]) => (<div key={l} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-4 py-3"><span className="text-sm font-medium text-slate-600">{l}</span><span className="text-sm font-black text-slate-950">{v}</span></div>))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
