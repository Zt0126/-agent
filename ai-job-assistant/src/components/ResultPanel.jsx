import { AlertCircle, CheckCircle2, Mail, MessageSquareText, WandSparkles } from 'lucide-react'
import AnalysisSkeleton from './AnalysisSkeleton'
import ExportButtons from './ExportButtons'
import GradientCard from './GradientCard'
import KeywordBlock from './KeywordBlock'
import ListBlock from './ListBlock'
import OptimizedResumePreview from './OptimizedResumePreview'
import QuestionGroup from './QuestionGroup'
import ScoreBar from './ScoreBar'
import ScoreRing from './ScoreRing'

const optimizedResumePreviewId = 'optimized-resume-preview'

const scoreItems = [
  { key: 'roleFitScore', label: '岗位匹配度', color: 'from-blue-500 to-cyan-400' },
  { key: 'keywordCoverageScore', label: '技能关键词覆盖率', color: 'from-emerald-500 to-cyan-400' },
  { key: 'projectQualityScore', label: '项目经历质量评分', color: 'from-amber-400 to-orange-400' },
  { key: 'expressionScore', label: '表达专业度评分', color: 'from-indigo-500 to-blue-500' },
  { key: 'outcomeScore', label: '量化成果程度评分', color: 'from-rose-500 to-orange-400' },
]

function ResultPanel({ result, loading, emptyTitle = '等待生成分析报告', onSaveHistory }) {
  if (loading) {
    return <AnalysisSkeleton />
  }

  if (!result) {
    return (
      <article className="rounded-lg border border-dashed border-blue-200 bg-white/75 p-8 text-center shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mx-auto grid size-14 place-items-center rounded-lg bg-blue-50 text-blue-600">
          <WandSparkles size={26} />
        </div>
        <h2 className="mt-5 text-2xl font-black text-slate-950">{emptyTitle}</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
          完成左侧信息填写后，系统会生成匹配分、关键词差距、简历优化建议、改写示例、求职邮件和分层面试题。
        </p>
      </article>
    )
  }

  return (
    <article className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-white/80 bg-white/80 shadow-xl shadow-blue-950/10 backdrop-blur">
        <div className="grid gap-0 lg:grid-cols-[280px_1fr]">
          <GradientCard className="flex items-center gap-5 p-5 text-white lg:grid lg:justify-items-center">
            <ScoreRing score={result.overallScore} />
            <div className="lg:text-center">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-cyan-100">
                Overall Match
              </p>
              <h2 className="mt-1 text-2xl font-black text-white">综合匹配分</h2>
              <p className="mt-2 text-sm text-blue-100">
                {result.profile?.targetRole || '目标岗位'} · {result.profile?.targetCity || '目标城市'}
              </p>
            </div>
          </GradientCard>

          <div className="grid gap-4 p-5">
            {scoreItems.map((item) => (
              <ScoreBar
                key={item.key}
                label={item.label}
                score={result[item.key]}
                color={item.color}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <KeywordBlock icon={CheckCircle2} title="已匹配关键词" keywords={result.matchedKeywords} tone="matched" />
        <KeywordBlock icon={AlertCircle} title="缺失关键词" keywords={result.missingKeywords} tone="missing" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <ListBlock title="核心优势" items={result.strengths ?? []} />
        <ListBlock title="主要短板" items={result.weaknesses ?? []} />
      </section>

      <ListBlock title="简历优化建议" items={result.resumeSuggestions ?? []} />

      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-950">优化后简历</h3>
            <p className="mt-1 text-sm font-medium text-slate-500">
              已按投递场景整理为可复制、可继续编辑、可直接导出的简历版本。
            </p>
          </div>
          <ExportButtons
            result={result}
            previewElementId={optimizedResumePreviewId}
            onSaveHistory={onSaveHistory}
          />
        </div>
        <OptimizedResumePreview id={optimizedResumePreviewId} result={result} />
      </section>

      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mb-4 flex items-center gap-2">
          <WandSparkles className="text-violet-600" size={19} />
          <h3 className="text-lg font-black text-slate-950">简历改写示例</h3>
        </div>
        <div className="grid gap-4">
          {(result.rewrittenResumeBullets ?? result.rewriteExamples ?? []).map((item) => (
            <div key={item.after} className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/80 p-4 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-black uppercase tracking-[0.12em] text-slate-400">Before</p>
                <p className="text-sm leading-7 text-slate-500">{item.before}</p>
              </div>
              <div>
                <p className="mb-2 text-xs font-black uppercase tracking-[0.12em] text-emerald-600">After</p>
                <p className="text-sm leading-7 text-slate-800">{item.after}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mb-4 flex items-center gap-2">
          <Mail className="text-blue-600" size={19} />
          <h3 className="text-lg font-black text-slate-950">求职邮件模板</h3>
        </div>
        <pre className="whitespace-pre-wrap rounded-lg bg-gradient-to-br from-slate-950 to-blue-950 p-4 text-sm leading-7 text-slate-100 shadow-inner">
          {result.emailTemplate}
        </pre>
      </section>

      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mb-4 flex items-center gap-2">
          <MessageSquareText className="text-amber-600" size={19} />
          <h3 className="text-lg font-black text-slate-950">分层面试题</h3>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <QuestionGroup title="通用面试题" questions={result.interviewQuestions.general ?? result.interviewQuestions.basic ?? []} />
          <QuestionGroup title="岗位相关题" questions={result.interviewQuestions.roleRelated ?? result.interviewQuestions.advanced ?? []} />
          <QuestionGroup title="项目追问题" questions={result.interviewQuestions.projectDeepDive ?? result.interviewQuestions.scenario ?? []} />
          <QuestionGroup title="压力面试题" questions={result.interviewQuestions.stress ?? []} />
        </div>
      </section>
    </article>
  )
}

export default ResultPanel
