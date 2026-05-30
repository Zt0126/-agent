import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import EmptyState from './EmptyState'
import { formatTime } from '../utils/format'

function HistoryList({ history, onDelete, deleting }) {
  if (!history.length) {
    return (
      <EmptyState title="暂无历史记录" subtitle="完成一次工作台分析后，报告会自动保存到你的云端账户。">
        <Link
          to="/workspace"
          className="mt-5 inline-flex rounded-lg bg-slate-950 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-950/15"
        >
          去生成第一份报告
        </Link>
      </EmptyState>
    )
  }

  return (
    <div className="grid gap-3">
      {history.map((record) => (
        <article
          key={record.id}
          className="grid gap-4 rounded-lg border border-white/80 bg-white/80 p-4 shadow-lg shadow-slate-900/5 backdrop-blur transition hover:border-blue-200 hover:shadow-xl md:grid-cols-[1fr_auto]"
        >
          <Link to={`/history/${record.id}`} className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-700">
                {record.target_role || record.result_json?.profile?.targetRole || '目标岗位'}
              </span>
              <span className="text-xs font-bold text-slate-400">{formatTime(record.created_at)}</span>
            </div>
            <h3 className="mt-3 text-lg font-black text-slate-950">
              综合匹配分 {Math.round(record.overall_score || 0)}
            </h3>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                style={{ width: `${Math.round(record.overall_score || 0)}%` }}
              />
            </div>
          </Link>

          <div className="flex items-center gap-3 md:justify-end">
            <Link
              to={`/history/${record.id}`}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
            >
              查看详情
            </Link>
            <button
              type="button"
              onClick={() => onDelete(record.id)}
              disabled={deleting === record.id}
              className="grid size-10 place-items-center rounded-lg border border-rose-100 bg-rose-50 text-rose-600 transition hover:bg-rose-100 disabled:opacity-60"
              aria-label="删除历史记录"
            >
              <Trash2 size={17} />
            </button>
          </div>
        </article>
      ))}
    </div>
  )
}

export default HistoryList
