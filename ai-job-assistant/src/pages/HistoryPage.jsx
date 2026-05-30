import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Trash2 } from 'lucide-react'
import HistoryList from '../components/HistoryList'
import ResultPanel from '../components/ResultPanel'
import PageLoader from '../components/PageLoader'
import EmptyState from '../components/EmptyState'
import { deleteAnalysisRecord, fetchAnalysisRecords } from '../lib/api/analysis'
import { formatTime } from '../utils/format'
import { useToast } from '../contexts/ToastContext'

export default function HistoryPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(null)
  const { addToast } = useToast()

  useEffect(() => {
    async function load() { try { setHistory(await fetchAnalysisRecords()) } catch (err) { console.error(err); addToast('加载历史记录失败', 'error') } finally { setLoading(false) } }
    load()
  }, [])

  const selected = useMemo(() => history.find((r) => r.id === id), [history, id])

  async function handleDelete(recordId) {
    setDeleting(recordId)
    try { await deleteAnalysisRecord(recordId); setHistory((prev) => prev.filter((r) => r.id !== recordId)); if (id === recordId) navigate('/history') }
    catch (err) { console.error(err); addToast('删除失败', 'error') }
    finally { setDeleting(null) }
  }

  if (loading) return <PageLoader />

  if (id) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 rounded-lg border border-white/80 bg-white/80 p-6 shadow-lg shadow-slate-900/5 backdrop-blur md:flex-row md:items-center md:justify-between">
          <div>
            <Link to="/history" className="mb-3 inline-flex items-center gap-2 text-sm font-black text-slate-500 transition hover:text-slate-950"><ArrowLeft size={17} />返回历史列表</Link>
            <h1 className="text-3xl font-black text-slate-950">历史详情</h1>
            {selected && <p className="mt-2 text-sm text-slate-500">{formatTime(selected.created_at)} · {selected.target_role}</p>}
          </div>
          {selected && <button onClick={() => handleDelete(selected.id)} disabled={deleting === selected.id} className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-black text-rose-600 transition hover:bg-rose-100 disabled:opacity-60"><Trash2 size={17} />{deleting === selected.id ? '删除中...' : '删除记录'}</button>}
        </div>
        {selected?.result_json ? (
          <div className="grid gap-6 lg:grid-cols-[320px_1fr] lg:items-start">
            <aside className="rounded-lg border border-white/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">Profile</p>
              <dl className="mt-4 grid gap-4">
                {[['求职身份', selected.result_json.profile?.identity], ['目标岗位', selected.target_role], ['目标城市', selected.result_json.profile?.targetCity], ['期望薪资', selected.result_json.profile?.expectedSalary]].map(([l, v]) => (<div key={l}><dt className="text-xs font-black text-slate-400">{l}</dt><dd className="mt-1 font-black text-slate-950">{v || '未填写'}</dd></div>))}
              </dl>
            </aside>
            <ResultPanel result={selected.result_json} />
          </div>
        ) : (
          <EmptyState title="没有找到这条记录" />
        )}
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 rounded-lg border border-white/80 bg-white/80 p-6 shadow-lg shadow-slate-900/5 backdrop-blur md:flex-row md:items-end md:justify-between">
        <div><p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">Cloud Storage</p><h1 className="mt-2 text-3xl font-black text-slate-950">历史记录</h1><p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500">所有分析报告保存在云端，随时随地查看。</p></div>
      </div>
      <HistoryList history={history} onDelete={handleDelete} deleting={deleting} />
    </main>
  )
}
