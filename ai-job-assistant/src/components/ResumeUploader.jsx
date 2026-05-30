import { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { AlertCircle, CheckCircle2, FileText, Loader2, UploadCloud } from 'lucide-react'
import { PARSE_FAILED_MESSAGE, parseResumeFile } from '../utils/parseResumeFile'

const acceptedFileTypes = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
}

const initialUploadState = {
  fileName: '',
  fileSize: '',
  fileType: '',
  status: '等待上传',
  message: '',
  error: '',
}

function ResumeUploader({ onTextParsed }) {
  const [uploadState, setUploadState] = useState(initialUploadState)
  const isParsing = uploadState.status === '解析中'

  async function handleFile(file) {
    if (!file) return

    setUploadState({
      fileName: file.name,
      fileSize: formatFileSize(file.size),
      fileType: getReadableFileType(file),
      status: '解析中',
      message: '正在解析文件内容...',
      error: '',
    })

    try {
      const text = await parseResumeFile(file)
      onTextParsed(text, file)
      setUploadState({
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        fileType: getReadableFileType(file),
        status: '解析成功',
        message: `已解析 ${text.length} 字，内容已填入简历输入框。`,
        error: '',
      })
    } catch (error) {
      setUploadState({
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        fileType: getReadableFileType(file),
        status: '解析失败',
        message: '',
        error: error?.message || PARSE_FAILED_MESSAGE,
      })
    }
  }

  const { getInputProps, getRootProps, isDragActive } = useDropzone({
    accept: acceptedFileTypes,
    disabled: isParsing,
    maxFiles: 1,
    multiple: false,
    onDrop: (acceptedFiles) => handleFile(acceptedFiles[0]),
    onDropRejected: () => {
      setUploadState({
        ...initialUploadState,
        status: '解析失败',
        error: '仅支持上传 .docx 或 .pdf 简历文件。',
      })
    },
  })

  return (
    <section className="mb-6 rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
      <div className="mb-4">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-600">
          Resume Import
        </p>
        <h2 className="mt-1 text-xl font-black text-slate-950">简历文件导入</h2>
      </div>

      <div
        {...getRootProps()}
        className={[
          'grid cursor-pointer gap-4 rounded-lg border-2 border-dashed p-5 transition',
          'sm:grid-cols-[auto_1fr] sm:items-center',
          isDragActive
            ? 'border-emerald-400 bg-emerald-50'
            : 'border-slate-200 bg-slate-50/80 hover:border-emerald-300 hover:bg-white',
          isParsing ? 'cursor-progress opacity-80' : '',
        ].join(' ')}
      >
        <input {...getInputProps()} />
        <div className="grid size-14 place-items-center rounded-lg bg-white text-emerald-600 shadow-sm">
          {isParsing ? <Loader2 className="animate-spin" size={26} /> : <UploadCloud size={28} />}
        </div>
        <div className="min-w-0">
          <p className="text-base font-black text-slate-900">
            {isDragActive ? '松开即可上传简历' : '拖拽 Word/PDF 简历到这里，或点击上传'}
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            支持 .docx 和可选中文字的 .pdf。解析成功后会自动填充到下方简历文本区，你仍可继续手动编辑。
          </p>
        </div>
      </div>

      <UploadMeta state={uploadState} />
    </section>
  )
}

function UploadMeta({ state }) {
  const hasFile = Boolean(state.fileName)
  const isSuccess = state.status === '解析成功'
  const isError = state.status === '解析失败'

  return (
    <div className="mt-4 grid gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm md:grid-cols-4">
      <MetaItem label="文件名" value={hasFile ? state.fileName : '尚未上传'} icon={FileText} />
      <MetaItem label="文件大小" value={hasFile ? state.fileSize : '-'} />
      <MetaItem label="文件类型" value={hasFile ? state.fileType : '.docx / .pdf'} />
      <MetaItem
        label="解析状态"
        value={state.status}
        tone={isSuccess ? 'success' : isError ? 'error' : 'muted'}
        icon={isSuccess ? CheckCircle2 : isError ? AlertCircle : undefined}
      />
      {(state.message || state.error) && (
        <p
          className={[
            'md:col-span-4 rounded-lg px-3 py-2 text-sm font-semibold',
            state.error ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700',
          ].join(' ')}
          role="status"
        >
          {state.error || state.message}
        </p>
      )}
    </div>
  )
}

function MetaItem({ label, value, tone = 'default', icon: Icon }) {
  const toneClass = {
    default: 'text-slate-800',
    muted: 'text-slate-500',
    success: 'text-emerald-700',
    error: 'text-rose-600',
  }[tone]

  return (
    <div className="min-w-0">
      <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className={`mt-1 flex min-w-0 items-center gap-1.5 font-bold ${toneClass}`}>
        {Icon && <Icon className="shrink-0" size={15} />}
        <span className="truncate">{value}</span>
      </p>
    </div>
  )
}

function formatFileSize(size) {
  if (!size) return '0 KB'
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(2)} MB`
}

function getReadableFileType(file) {
  const extension = file.name.split('.').pop()?.toUpperCase()
  if (extension === 'PDF') return 'PDF'
  if (extension === 'DOCX') return 'Word DOCX'
  return file.type || extension || '未知类型'
}

export default ResumeUploader
