import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Trash2, Upload } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { createResume, deleteResume, fetchResumes, uploadResumeFile } from '../lib/api/resumes'
import Spinner from '../components/Spinner'

export default function ResumesPage() {
  const { user } = useAuth()
  const { addToast } = useToast()
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => { loadResumes() }, [])

  async function loadResumes() {
    try { setResumes(await fetchResumes()) }
    catch (err) { console.error(err); addToast('加载简历失败，请刷新重试', 'error') }
    finally { setLoading(false) }
  }

  async function handleUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadResumeFile(user.id, file)
      await createResume({ user_id: user.id, title: file.name, file_name: file.name, file_url: url, raw_text: '' })
      await loadResumes()
    } catch (err) { addToast(err.message, 'error') }
    finally { setUploading(false); e.target.value = '' }
  }

  async function handleDelete(id) {
    if (!confirm('确定删除这份简历吗？')) return
    setDeleting(id)
    try { await deleteResume(id); setResumes((prev) => prev.filter((r) => r.id !== id)) }
    catch (err) { addToast(err.message, 'error') }
    finally { setDeleting(null) }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-lg border border-white/80 bg-white/80 p-6 shadow-lg shadow-slate-900/5 backdrop-blur">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">My Resumes</p><h1 className="mt-2 text-3xl font-black text-slate-950">我的简历</h1><p className="mt-2 text-sm text-slate-500">管理你上传的简历文件</p></div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-950/15 transition hover:bg-blue-950">
            <Upload size={16} />上传简历<input type="file" accept=".pdf,.docx,.doc" onChange={handleUpload} className="hidden" disabled={uploading} />
          </label>
        </div>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-20"><Spinner /></div>
      ) : resumes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 py-16 text-center backdrop-blur-sm">
          <FileText size={40} className="mx-auto mb-3 text-slate-300" />
          <p className="text-sm font-medium text-slate-500">还没有上传简历</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resumes.map((resume) => (
            <div key={resume.id} className="group rounded-2xl border border-white/70 bg-white/80 p-5 shadow-sm shadow-slate-900/5 backdrop-blur-xl transition hover:shadow-md">
              <div className="mb-3 grid size-10 place-items-center rounded-lg bg-blue-50"><FileText size={20} className="text-blue-600" /></div>
              <h3 className="font-bold text-slate-800 truncate">{resume.title}</h3>
              <p className="mt-1 text-xs text-slate-400">{new Date(resume.created_at).toLocaleDateString('zh-CN')}</p>
              <div className="mt-4 flex gap-2">
                <Link to={`/workspace?resume=${resume.id}`} className="flex-1 rounded-lg bg-slate-100 py-1.5 text-center text-xs font-bold text-slate-600 transition hover:bg-blue-50 hover:text-blue-700">分析优化</Link>
                <button onClick={() => handleDelete(resume.id)} disabled={deleting === resume.id} className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-60" aria-label="删除简历"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
