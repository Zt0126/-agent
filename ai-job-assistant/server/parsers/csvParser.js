import { parseJobText } from './textParser.js'

const HEADER_MAP = {
  title: 'title',
  'job title': 'title',
  岗位: 'title',
  岗位名称: 'title',
  职位: 'title',
  职位名称: 'title',
  company: 'company',
  'company name': 'company',
  公司: 'company',
  公司名称: 'company',
  city: 'city',
  location: 'city',
  城市: 'city',
  工作城市: 'city',
  工作地点: 'city',
  salary: 'salary',
  薪资: 'salary',
  薪资范围: 'salary',
  education: 'education',
  degree: 'education',
  学历: 'education',
  学历要求: 'education',
  experience: 'experience',
  经验: 'experience',
  工作经验: 'experience',
  source: 'source',
  platform: 'source',
  来源: 'source',
  平台: 'source',
  sourceurl: 'sourceUrl',
  url: 'sourceUrl',
  link: 'sourceUrl',
  链接: 'sourceUrl',
  description: 'rawText',
  jd: 'rawText',
  rawtext: 'rawText',
  岗位描述: 'rawText',
  描述: 'rawText',
  原文: 'rawText',
  keywords: 'keywords',
  关键词: 'keywords',
  matchscore: 'matchScore',
  匹配度: 'matchScore',
}

export function parseCsv(text) {
  const rows = parseCsvRows(text)
  if (rows.length < 2) return []

  const headers = rows[0].map(normalizeHeader)

  return rows
    .slice(1)
    .filter((row) => row.some((cell) => cell.trim()))
    .map((row) => {
      const record = Object.fromEntries(headers.map((header, index) => [header, row[index] || '']))
      const parsed = record.rawText ? parseJobText(record.rawText) : {}

      return {
        ...parsed,
        ...record,
        source: record.source || parsed.source || 'csv_import',
        keywords: record.keywords || parsed.keywords || [],
      }
    })
}

function normalizeHeader(header) {
  const key = String(header ?? '').trim().toLowerCase()
  return HEADER_MAP[key] || key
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
