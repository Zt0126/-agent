import { parseJobText } from './jobAiMock'

export const JOB_STATUS_OPTIONS = ['未投递', '已投递', '面试中', '已拒绝', '已录用']

export const JOB_STATUS_COLORS = { '未投递': 'bg-slate-100 text-slate-600', '已投递': 'bg-blue-50 text-blue-700', '面试中': 'bg-amber-50 text-amber-700', '已拒绝': 'bg-red-50 text-red-600', '已录用': 'bg-emerald-50 text-emerald-700' }

function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function normalizeJob(job) {
  const now = new Date().toISOString()
  const rawText = job.rawText || job.description || ''

  return {
    id: job.id || createId(),
    title: job.title?.trim() || '未命名岗位',
    company: job.company?.trim() || '未填写公司',
    city: job.city?.trim() || '未填写城市',
    salary: job.salary?.trim() || '面议',
    degree: job.degree?.trim() || '不限',
    source: job.source?.trim() || '手动导入',
    url: job.url?.trim() || '',
    description: job.description?.trim() || rawText,
    rawText,
    favorite: Boolean(job.favorite),
    status: JOB_STATUS_OPTIONS.includes(job.status) ? job.status : '未投递',
    createdAt: job.createdAt || now,
    updatedAt: job.updatedAt || now,
  }
}

export function parseCsv(text) {
  const rows = parseCsvRows(text)
  if (rows.length < 2) return []

  const headers = rows[0].map((header) => normalizeHeader(header))

  return rows
    .slice(1)
    .filter((row) => row.some((cell) => cell.trim()))
    .map((row) => {
      const record = Object.fromEntries(headers.map((header, index) => [header, row[index] || '']))
      const rawText = record.rawText || record.description || record.jd || ''
      const parsed = rawText ? parseJobText(rawText) : {}

      return normalizeJob({
        ...parsed,
        title: record.title || parsed.title,
        company: record.company || parsed.company,
        city: record.city || parsed.city,
        salary: record.salary || parsed.salary,
        degree: record.degree || parsed.degree,
        source: record.source || parsed.source || 'CSV 导入',
        url: record.url || parsed.url,
        description: record.description || record.jd || parsed.description,
        rawText: rawText || [record.title, record.company, record.city, record.description].filter(Boolean).join('\n'),
      })
    })
}

function normalizeHeader(header) {
  const key = String(header ?? '').trim().toLowerCase()
  const headerMap = {
    岗位: 'title',
    岗位名称: 'title',
    职位: 'title',
    职位名称: 'title',
    title: 'title',
    公司: 'company',
    公司名称: 'company',
    company: 'company',
    城市: 'city',
    工作城市: 'city',
    地点: 'city',
    city: 'city',
    薪资: 'salary',
    薪资范围: 'salary',
    salary: 'salary',
    学历: 'degree',
    学历要求: 'degree',
    degree: 'degree',
    来源: 'source',
    平台: 'source',
    source: 'source',
    链接: 'url',
    url: 'url',
    jd: 'jd',
    描述: 'description',
    岗位描述: 'description',
    description: 'description',
    原文: 'rawText',
    rawtext: 'rawText',
  }

  return headerMap[key] || key
}

function parseCsvRows(text) {
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const nextChar = text[index + 1]

    if (char === '"' && inQuotes && nextChar === '"') {
      cell += '"'
      index += 1
      continue
    }

    if (char === '"') {
      inQuotes = !inQuotes
      continue
    }

    if (char === ',' && !inQuotes) {
      row.push(cell.trim())
      cell = ''
      continue
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') index += 1
      row.push(cell.trim())
      rows.push(row)
      row = []
      cell = ''
      continue
    }

    cell += char
  }

  row.push(cell.trim())
  rows.push(row)

  return rows.filter((item) => item.some((cellValue) => cellValue.trim()))
}
