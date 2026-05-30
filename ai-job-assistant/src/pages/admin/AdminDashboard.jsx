import { useEffect, useState } from 'react'
import { BarChart3, Briefcase, FileText, TrendingUp, Upload, Users } from 'lucide-react'
import { fetchAnalysesToday, fetchNewUsersToday, fetchTotalExports, fetchTotalJobs, fetchTotalResumes, fetchTotalUsers } from '../../lib/api/admin'
import { useToast } from '../../contexts/ToastContext'
import Spinner from '../../components/Spinner'
import StatCard from '../../components/StatCard'
import PageHeader from '../../components/PageHeader'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const { addToast } = useToast()

  useEffect(() => {
    async function load() {
      try {
        const [totalUsers, newToday, analysesToday, totalResumes, totalJobs, totalExports] = await Promise.all([
          fetchTotalUsers(), fetchNewUsersToday(), fetchAnalysesToday(), fetchTotalResumes(), fetchTotalJobs(), fetchTotalExports(),
        ])
        setStats({ totalUsers, newToday, analysesToday, totalResumes, totalJobs, totalExports })
      } catch (err) { console.error(err); addToast('加载管理数据失败', 'error') }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const cards = [
    { label: '总用户数', value: stats?.totalUsers ?? 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: '今日新增用户', value: stats?.newToday ?? 0, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: '今日分析次数', value: stats?.analysesToday ?? 0, icon: BarChart3, color: 'text-violet-600', bg: 'bg-violet-50' },
    { label: '简历上传数', value: stats?.totalResumes ?? 0, icon: Upload, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { label: '岗位导入数', value: stats?.totalJobs ?? 0, icon: Briefcase, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: '导出次数', value: stats?.totalExports ?? 0, icon: FileText, color: 'text-rose-600', bg: 'bg-rose-50' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader title="管理后台" subtitle="系统概览和数据统计" />
      {loading ? (
        <div className="flex items-center justify-center py-20"><Spinner /></div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {cards.map((card) => (
            <StatCard key={card.label} label={card.label} value={card.value} icon={card.icon} color={card.color} bg={card.bg} />
          ))}
        </div>
      )}
    </div>
  )
}
