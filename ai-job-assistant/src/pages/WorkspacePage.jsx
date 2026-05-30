import { useMemo, useState } from 'react'
import CandidateForm from '../components/CandidateForm'
import ResultPanel from '../components/ResultPanel'
import ResumeUploader from '../components/ResumeUploader'
import { analyzeResumeAsync } from '../utils/analyzeResume'
import { saveAnalysisRecord } from '../lib/api/analysis'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

const initial = { identity: '', targetRole: '', targetCity: '', expectedSalary: '', resumeText: '', jobText: '' }

export default function WorkspacePage() {
  const { user } = useAuth()
  const { addToast } = useToast()
  const [formData, setFormData] = useState(initial)
  const [result, setResult] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)

  const canAnalyze = useMemo(() => formData.resumeText.trim().length >= 20 && formData.jobText.trim().length >= 20 && Boolean(formData.targetRole), [formData])

  async function handleAnalyze() {
    if (!canAnalyze) return
    setAnalyzing(true)
    try {
      const r = await analyzeResumeAsync(formData)
      setResult(r)
      if (user) {
        await saveAnalysisRecord({ user_id: user.id, target_role: formData.targetRole, overall_score: r.overallScore, result_json: r })
      }
    } catch (err) {
      console.error('Analysis failed:', err)
      addToast('分析失败，请稍后重试', 'error')
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 overflow-hidden rounded-lg border border-white/80 bg-white/80 p-6 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div><p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">Analysis Workspace</p><h1 className="mt-2 text-3xl font-black text-slate-950">分析工作台</h1></div>
          <div className="grid grid-cols-3 gap-2 text-center">{['关键词抽取','多维评分','云端存储'].map((i) => (<span key={i} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-600">{i}</span>))}</div>
        </div>
      </div>
      <ResumeUploader onTextParsed={(t) => setFormData((f) => ({ ...f, resumeText: t }))} />
      <div className="grid gap-6 lg:grid-cols-[440px_1fr] lg:items-start">
        <CandidateForm formData={formData} onChange={setFormData} onAnalyze={handleAnalyze} onReset={() => { setFormData(initial); setResult(null) }} canAnalyze={canAnalyze} saving={analyzing} />
        <ResultPanel result={result} loading={analyzing} />
      </div>
    </main>
  )
}
