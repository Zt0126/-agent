import { useId } from 'react'

function ResumeTextEditor({
  label = '简历文本',
  value,
  onChange,
  placeholder = '粘贴教育背景、实习经历、项目经历、技能、获奖等内容...',
  helperText = '可直接粘贴文本；上传 Word/PDF 后也会自动填充到这里。',
}) {
  const editorId = useId()

  return (
    <div className="grid gap-2">
      <label htmlFor={editorId} className="grid gap-1 text-sm font-black text-slate-700">
        {label}
        <small className="text-xs font-semibold leading-5 text-slate-400">{helperText}</small>
      </label>
      <textarea
        id={editorId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="min-h-64 w-full rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-blue-100"
      />
    </div>
  )
}

export default ResumeTextEditor
