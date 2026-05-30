import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Briefcase, FileText, Plus, Send, TrendingUp } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { fetchResumes } from '../lib/api/resumes'
import { fetchJobs } from '../lib/api/jobs'
import { fetchAnalysisRecords } from '../lib/api/analysis'
import OnboardingGuide from '../components/OnboardingGuide'
import Spinner from '../components/Spinner'
import StatCard from '../components/StatCard'
import PageHeader from '../components/PageHeader'

export default function DashboardPage() {
  const { user, profile } = useAuth()
  const { addToast } = useToast()
  const [stats, setStats] = useState({ resumes: 0, jobs: 0, applications: 0 })
  const [recentAnalyses, setRecentAnalyses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [resumes, jobs, analyses] = await Promise.all([
          fetchResumes(), fetchJobs(), fetchAnalysisRecords(),
        ])
        setStats({
          resumes: resumes.length,
          jobs: jobs.length,
          applications: jobs.filter((j) => j.status !== '未投递').length,
        })
        setRecentAnalyses(analyses.slice(0, 5))
      } catch (err) { console.error('Failed to load dashboard:', err); addToast('加载失败，请刷新重试', 'error') }
      finally { setLoading(false) }
    }
    load()
  }, [])

  const statCards = [
    { label: '我的简历', value: stats.resumes, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: '岗位库', value: stats.jobs, icon: Briefcase, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { label: '已投递', value: stats.applications, icon: Send, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: '分析记录', value: recentAnalyses.length, icon: BarChart3, color: 'text-violet-600', bg: 'bg-violet-50' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={`你好，${profile?.display_name || user?.email?.split('@')[0] || '用户'}`}
        subtitle="欢迎回到你的求职工作台"
      />
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <>
          <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {statCards.map((card) => (
              <StatCard key={card.label} {...card} />
            ))}
          </div>
          {stats.jobs === 0 && stats.resumes === 0 ? (
            <OnboardingGuide />
          ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/70 bg-white/80 p-6 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
              <h2 className="mb-4 text-lg font-black text-slate-950">快捷操作</h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { to: '/resumes', label: '上传简历', icon: Plus },
                  { to: '/jobs/import', label: '导入岗位', icon: Briefcase },
                  { to: '/workspace', label: '简历分析', icon: TrendingUp },
                  { to: '/applications', label: '投递看板', icon: Send },
                ].map(({ to, label, icon: Icon }) => (
                  <Link key={to} to={to} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">
                    <Icon size={18} />{label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-white/70 bg-white/80 p-6 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
              <h2 className="mb-4 text-lg font-black text-slate-950">最近分析</h2>
              {recentAnalyses.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-400">
                  <BarChart3 size={32} className="mx-auto mb-2 opacity-40" />
                  还没有分析记录
                </div>
              ) : (
                <div className="space-y-2">
                  {recentAnalyses.map((record) => (
                    <Link key={record.id} to={`/history/${record.id}`} className="flex items-center justify-between rounded-lg border border-slate-100 bg-white p-3 text-sm transition hover:border-blue-200">
                      <div>
                        <span className="font-bold text-slate-800">{record.target_role || '分析'}</span>
                        <span className="ml-2 text-xs text-slate-400">{new Date(record.created_at).toLocaleDateString('zh-CN')}</span>
                      </div>
                      {record.overall_score != null && (
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">{Math.round(record.overall_score)} 分</span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
          )}
        </>
      )}
    </div>
  )
}
