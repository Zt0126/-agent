import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function LandingPage() {
  const { user, loading } = useAuth()

  if (loading) return null

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-white/70 bg-white/80 p-8 shadow-xl shadow-slate-900/5 backdrop-blur-xl sm:p-12">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
            AI 驱动的智能求职助手
          </h1>
          <p className="mt-4 text-lg leading-7 text-slate-500">
            JobRadar AI 帮助你高效管理岗位库、智能分析简历匹配度、一键导出优化简历，让你的求职效率翻倍。
          </p>
          <div className="mt-8 flex justify-center gap-4">
            {user ? (
              <Link to="/dashboard" className="rounded-lg bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950">
                进入工作台
              </Link>
            ) : (
              <>
                <Link to="/register" className="rounded-lg bg-slate-950 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950">
                  免费注册
                </Link>
                <Link to="/login" className="rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
                  登录
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: '岗位管理', desc: '一键导入、智能去重、多维度筛选' },
          { title: '简历分析', desc: 'AI 关键词匹配，多维度评分报告' },
          { title: '投递看板', desc: '看板式管理投递进度和状态流转' },
          { title: '云端同步', desc: '数据云端存储，随时随地访问' },
        ].map((item) => (
          <div key={item.title} className="rounded-xl border border-white/70 bg-white/80 p-6 shadow-sm shadow-slate-900/5 backdrop-blur-xl">
            <h3 className="text-lg font-black text-slate-950">{item.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">{item.desc}</p>
          </div>
        ))}
      </section>
    </main>
  )
}
