import { apiDelete, apiGet, apiPatch, apiPost } from './client'

const STATUS_TO_API = {
  未投递: 'not_applied',
  已投递: 'applied',
  面试中: 'interviewing',
  已拒绝: 'rejected',
  已录用: 'offered',
}

const STATUS_FROM_API = {
  not_applied: '未投递',
  applied: '已投递',
  interviewing: '面试中',
  rejected: '已拒绝',
  offered: '已录用',
  archived: '已录用',
}

function toApiFields(job) {
  const mapped = {}
  for (const [key, value] of Object.entries(job)) {
    if (value === undefined || value === null) continue
    if (key === 'raw_text') mapped.rawText = value
    else if (key === 'source_url') mapped.sourceUrl = value
    else if (key === 'degree') mapped.education = value
    else if (key === 'created_at') mapped.createdAt = value
    else if (key === 'updated_at') mapped.updatedAt = value
    else if (key === 'status' && STATUS_TO_API[value]) mapped.status = STATUS_TO_API[value]
    else mapped[key] = value
  }
  return mapped
}

function fromApiFields(job) {
  const mapped = {}
  for (const [key, value] of Object.entries(job)) {
    if (key === 'rawText') mapped.raw_text = value
    else if (key === 'sourceUrl') mapped.source_url = value
    else if (key === 'education') mapped.degree = value
    else if (key === 'createdAt') mapped.created_at = value
    else if (key === 'updatedAt') mapped.updated_at = value
    else if (key === 'status' && STATUS_FROM_API[value]) mapped.status = STATUS_FROM_API[value]
    else mapped[key] = value
  }
  return mapped
}

export async function fetchJobs(filters = {}) {
  const params = {}
  if (filters.status) params.status = STATUS_TO_API[filters.status] || filters.status
  if (filters.city) params.city = filters.city
  if (filters.keyword) params.keyword = filters.keyword
  if (filters.page) params.page = filters.page
  if (filters.pageSize) params.pageSize = filters.pageSize

  const result = await apiGet('/api/jobs', params)
  const jobs = (result.data || []).map(fromApiFields)

  if (filters.favorite) return jobs.filter((j) => j.favorite)
  return jobs
}

export async function fetchJobById(id) {
  const result = await apiGet(`/api/jobs/${id}`)
  return fromApiFields(result.data)
}

export async function createJob(job) {
  const result = await apiPost('/api/jobs', toApiFields(job))
  return fromApiFields(result.data)
}

export async function upsertJobs(jobs) {
  const apiJobs = jobs.map(toApiFields)
  const csvHeader = 'title,company,city,salary,education,experience,source,sourceUrl,rawText'
  const csvRows = apiJobs.map((j) =>
    [j.title, j.company, j.city, j.salary, j.education, j.experience, j.source, j.sourceUrl, j.rawText]
      .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
      .join(','),
  )
  const csvText = [csvHeader, ...csvRows].join('\n')
  const result = await apiPost('/api/jobs/import-csv', csvText, { contentType: 'text/csv' })
  return {
    added: result.data.added,
    duplicated: result.data.updated,
    jobs: (result.data.jobs || []).map(fromApiFields),
  }
}

export async function updateJob(id, updates) {
  const result = await apiPatch(`/api/jobs/${id}`, toApiFields(updates))
  return fromApiFields(result.data)
}

export async function deleteJob(id) {
  await apiDelete(`/api/jobs/${id}`)
}

export async function fetchJobCount() {
  const result = await apiGet('/api/jobs', { pageSize: 1 })
  return result.total || 0
}
