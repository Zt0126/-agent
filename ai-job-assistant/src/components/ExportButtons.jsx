import { useState } from 'react'
import { Clipboard, Download, FileText, Save } from 'lucide-react'
import {
  copyOptimizedResume,
  exportResumeToDocx,
  exportResumeToPdf,
  hasOptimizedResumeContent,
} from '../utils/exportResume'
import { saveHistoryRecord } from '../utils/historyStorage'
import { recordExport } from '../lib/api/exports'
import { useToast } from '../contexts/ToastContext'

function ExportButtons({ result, previewElementId, onSaveHistory }) {
  const [busyAction, setBusyAction] = useState('')
  const { addToast } = useToast()
  const canExport = hasOptimizedResumeContent(result)

  async function runAction(actionName, successText, action) {
    if (!canExport) return

    setBusyAction(actionName)

    try {
      await action()
      addToast(successText, 'success')
    } catch (error) {
      addToast(error?.message || '导出失败，请稍后重试。', 'error')
    } finally {
      setBusyAction('')
    }
  }

  function handleSaveHistory() {
    if (!canExport) return

    try {
      const records = onSaveHistory ? onSaveHistory(result) : saveHistoryRecord(result)
      addToast(`已保存到历史记录，共 ${records.length} 条。`, 'success')
    } catch {
      addToast('保存失败，请检查浏览器 localStorage 权限。', 'error')
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <ActionButton
          icon={Clipboard}
          label="复制优化后简历"
          disabled={!canExport || Boolean(busyAction)}
          onClick={() =>
            runAction('copy', '已复制优化后简历。', async () => {
              await copyOptimizedResume(result)
              await recordExport('copy', window.location.pathname)
            })
          }
        />
        <ActionButton
          icon={Download}
          label="导出 Word"
          disabled={!canExport || Boolean(busyAction)}
          busy={busyAction === 'word'}
          onClick={() =>
            runAction('word', 'Word 已开始下载。', async () => {
              await exportResumeToDocx(result)
              await recordExport('word', window.location.pathname)
            })
          }
        />
        <ActionButton
          icon={FileText}
          label="导出 PDF"
          disabled={!canExport || Boolean(busyAction)}
          busy={busyAction === 'pdf'}
          onClick={() =>
            runAction('pdf', 'PDF 已开始下载。', async () => {
              await exportResumeToPdf(result, previewElementId)
              await recordExport('pdf', window.location.pathname)
            })
          }
        />
        <ActionButton
          icon={Save}
          label="保存到历史记录"
          disabled={!canExport || Boolean(busyAction)}
          onClick={handleSaveHistory}
        />
      </div>

      {!canExport && (
        <p className="text-sm font-semibold text-slate-400">
          暂无优化后简历内容，生成分析后可复制或导出。
        </p>
      )}
    </div>
  )
}

function ActionButton({ icon: Icon, label, disabled, busy, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 shadow-sm transition hover:border-blue-100 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon size={16} />
      {busy ? '处理中...' : label}
    </button>
  )
}

export default ExportButtons
