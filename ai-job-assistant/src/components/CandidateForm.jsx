import { useId } from 'react'
import { ClipboardList, RotateCcw, Sparkles } from 'lucide-react'
import ResumeTextEditor from './ResumeTextEditor'
import { getRoleOptions } from '../utils/analyzeResume'
import { roleJobDescriptionTemplates, sampleJobDescription, sampleResume } from '../data/cases'

const roleOptions = getRoleOptions()
const identityOptions = ['2026 届本科生', '2026 届研究生', '应届毕业生', '实习转正候选人']

function CandidateForm({ formData, onChange, onAnalyze, onReset, canAnalyze, saving }) {
  function updateField(field, value) {
    onChange({ ...formData, [field]: value })
  }

  function isPresetJobDescription(value) {
    const trimmedValue = value.trim()
    return Object.values(roleJobDescriptionTemplates).some(
      (template) => template.trim() === trimmedValue,
    )
  }

  function updateTargetRole(targetRole) {
    const nextJobText = roleJobDescriptionTemplates[targetRole]
    const shouldAutoFill = !formData.jobText.trim() || isPresetJobDescription(formData.jobText)

    onChange({
      ...formData,
      targetRole,
      jobText: shouldAutoFill && nextJobText ? nextJobText : formData.jobText,
    })
  }

  function fillSample() {
    onChange({
      identity: '2026 届本科生',
      targetRole: 'AI 产品助理',
      targetCity: '上海',
      expectedSalary: '10k-15k',
      resumeText: sampleResume,
      jobText: sampleJobDescription,
    })
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        onAnalyze()
      }}
    >
      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">
              Candidate Profile
            </p>
            <h2 className="mt-1 text-xl font-black text-slate-950">求职身份</h2>
          </div>
          <button
            type="button"
            onClick={fillSample}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700 transition hover:bg-white"
          >
            <ClipboardList size={16} />
            填充案例
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="求职身份">
            <select
              value={formData.identity}
              onChange={(event) => updateField('identity', event.target.value)}
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white/90 px-3 text-sm font-semibold text-slate-800 outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100"
            >
              <option value="">请选择身份</option>
              {identityOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>

          <Field label="目标岗位">
            <select
              value={formData.targetRole}
              onChange={(event) => updateTargetRole(event.target.value)}
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white/90 px-3 text-sm font-semibold text-slate-800 outline-none transition focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100"
            >
              <option value="">请选择岗位</option>
              {roleOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>

          <Field label="目标城市">
            <input
              value={formData.targetCity}
              onChange={(event) => updateField('targetCity', event.target.value)}
              placeholder="例如：上海 / 杭州 / 深圳"
              autoComplete="address-level2"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white/90 px-3 text-sm font-semibold text-slate-800 outline-none transition placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100"
            />
          </Field>

          <Field label="期望薪资">
            <input
              value={formData.expectedSalary}
              onChange={(event) => updateField('expectedSalary', event.target.value)}
              placeholder="例如：10k-15k"
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white/90 px-3 text-sm font-semibold text-slate-800 outline-none transition placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-100"
            />
          </Field>
        </div>
      </section>

      <section className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="mb-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-600">
            Resume And JD
          </p>
          <h2 className="mt-1 text-xl font-black text-slate-950">材料输入</h2>
        </div>

        <div className="grid gap-4">
          <ResumeTextEditor
            value={formData.resumeText}
            onChange={(value) => updateField('resumeText', value)}
          />
          <TextAreaField
            label="岗位 JD"
            value={formData.jobText}
            onChange={(value) => updateField('jobText', value)}
            placeholder="粘贴岗位职责、任职要求、技能关键词和加分项..."
            helperText="选择目标岗位后会自动生成 JD 模板，你可以继续按真实招聘信息修改。"
          />
        </div>
      </section>

      <div className="flex flex-col gap-3 rounded-lg border border-white/80 bg-white/80 p-4 shadow-lg shadow-slate-900/5 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-medium text-slate-500">
          简历和 JD 均达到 20 字后即可生成完整分析报告。
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50 sm:flex-none"
          >
            <RotateCcw size={17} />
            重置
          </button>
          <button
            type="submit"
            disabled={!canAnalyze || saving}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-slate-950 to-blue-950 px-5 py-3 text-sm font-black text-white shadow-lg shadow-blue-950/15 transition hover:from-blue-950 hover:to-cyan-800 disabled:opacity-40 sm:flex-none"
          >
            <Sparkles size={17} />
            {saving ? '保存中...' : '生成分析'}
          </button>
        </div>
      </div>
    </form>
  )
}

function Field({ label, children }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black text-slate-700">{label}</span>
      {children}
    </label>
  )
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  helperText,
  statusText,
  errorText,
  action,
}) {
  const textareaId = useId()

  return (
    <div className="grid gap-2">
      <div className="flex flex-col gap-2 text-sm font-black text-slate-700 sm:flex-row sm:items-start sm:justify-between">
        <label htmlFor={textareaId} className="grid gap-1">
          {label}
          {helperText && <small className="text-xs font-semibold text-slate-400">{helperText}</small>}
        </label>
        {action && <span className="shrink-0">{action}</span>}
      </div>
      <textarea
        id={textareaId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="min-h-52 w-full rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-100"
      />
      {statusText && <span className="text-xs font-semibold text-emerald-600">{statusText}</span>}
      {errorText && <span className="text-xs font-semibold text-rose-600">{errorText}</span>}
    </div>
  )
}

export default CandidateForm
