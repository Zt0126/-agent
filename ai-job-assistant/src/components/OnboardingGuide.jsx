import { Link } from 'react-router-dom'
import { Briefcase, FileText, LayoutDashboard, TrendingUp, ArrowRight } from 'lucide-react'

const steps = [
  {
    icon: FileText,
    label: '上传简历',
    desc: '拖拽或选择你的简历文件（PDF/DOCX）',
    to: '/resumes',
  },
  {
    icon: Briefcase,
    label: '导入岗位',
    desc: '粘贴或 CSV 导入目标岗位 JD',
    to: '/jobs/import',
  },
  {
    icon: TrendingUp,
    label: '分析匹配',
    desc: '在工作台获得 AI 匹配分和优化建议',
    to: '/workspace',
  },
  {
    icon: LayoutDashboard,
    label: '投递看板',
    desc: '管理投递进度，追踪面试流程',
    to: '/applications',
  },
]

export default function OnboardingGuide({ title = '从这里开始', description = '三步开启你的求职之旅' }) {
  return (
    <div className="rounded-xl border border-dashed border-blue-200 bg-gradient-to-br from-blue-50/60 to-white p-8 text-center">
      <h2 className="text-xl font-black text-slate-950">{title}</h2>
      <p className="mt-2 text-sm leading-7 text-slate-500">{description}</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <Link
            key={step.label}
            to={step.to}
            className="group relative flex flex-col items-center rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm transition hover:border-blue-200 hover:shadow-md"
          >
            <span className="absolute -top-3 grid size-6 place-items-center rounded-full bg-blue-600 text-xs font-black text-white">
              {index + 1}
            </span>
            <div className="mt-2 grid size-10 place-items-center rounded-lg bg-blue-50 text-blue-600 transition group-hover:bg-blue-100">
              <step.icon size={20} />
            </div>
            <span className="mt-3 text-sm font-black text-slate-800">{step.label}</span>
            <span className="mt-1 text-xs leading-5 text-slate-400">{step.desc}</span>
            <ArrowRight
              size={14}
              className="mt-2 text-blue-300 opacity-0 transition group-hover:opacity-100"
            />
          </Link>
        ))}
      </div>
    </div>
  )
}
