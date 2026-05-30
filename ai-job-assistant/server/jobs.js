import crypto from 'node:crypto'

export const JOB_STATUS_OPTIONS = [
  'not_applied',
  'applied',
  'interviewing',
  'rejected',
  'offered',
  'archived',
]

export function createJobId() {
  return crypto.randomUUID()
}

export function serializeJob(row) {
  if (!row) return null

  return {
    ...row,
    keywords: parseKeywords(row.keywords),
    matchScore: Number(row.matchScore || 0),
    favorite: Number(row.favorite ?? 0),
  }
}

export function normalizeJob(input = {}, previous = {}) {
  const now = new Date().toISOString()
  const rawText = pick(input.rawText, input.description, previous.rawText, '')
  const keywords = normalizeKeywords(input.keywords ?? previous.keywords ?? [])
  const matchScore = Number.isFinite(Number(input.matchScore))
    ? Number(input.matchScore)
    : estimateMatchScore({ ...input, rawText, keywords })

  return {
    id: pick(input.id, previous.id, createJobId()),
    title: pick(input.title, previous.title, 'Untitled job').trim(),
    company: pick(input.company, previous.company, 'Unknown company').trim(),
    city: pick(input.city, previous.city, '').trim(),
    salary: pick(input.salary, previous.salary, '').trim(),
    education: pick(input.education, input.degree, previous.education, '').trim(),
    experience: pick(input.experience, previous.experience, '').trim(),
    source: pick(input.source, previous.source, 'manual').trim(),
    sourceUrl: pick(input.sourceUrl, input.url, previous.sourceUrl, '').trim(),
    rawText: String(rawText || '').trim(),
    keywords,
    matchScore: Math.max(0, Math.min(100, Math.round(matchScore))),
    status: JOB_STATUS_OPTIONS.includes(input.status) ? input.status : previous.status || 'not_applied',
    favorite: Number(input.favorite ?? previous.favorite ?? 0),
    createdAt: pick(input.createdAt, previous.createdAt, now),
    updatedAt: now,
  }
}

export function jobToDbParams(job) {
  return {
    ...job,
    keywords: JSON.stringify(job.keywords || []),
  }
}

function pick(...values) {
  return values.find((value) => value !== undefined && value !== null) ?? ''
}

function normalizeKeywords(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      if (Array.isArray(parsed)) return normalizeKeywords(parsed)
    } catch {
      return value
        .split(/[,，、\s]+/)
        .map((item) => item.trim())
        .filter(Boolean)
    }
  }

  return []
}

function parseKeywords(value) {
  try {
    const parsed = JSON.parse(value || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function estimateMatchScore(job) {
  const filledFields = [
    job.title,
    job.company,
    job.city,
    job.salary,
    job.education || job.degree,
    job.experience,
    job.source,
    job.rawText,
  ].filter(Boolean).length

  const keywordBonus = Math.min(20, (job.keywords?.length || 0) * 4)
  return 35 + filledFields * 5 + keywordBonus
}
