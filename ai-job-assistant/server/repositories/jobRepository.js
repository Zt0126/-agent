import { getDb } from '../db.js'
import { jobToDbParams, normalizeJob, serializeJob } from '../jobs.js'

const INSERT_SQL = `
  INSERT INTO jobs (
    id, title, company, city, salary, education, experience, source, sourceUrl,
    rawText, keywords, matchScore, status, favorite, createdAt, updatedAt
  ) VALUES (
    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
  )
`

export function listJobs(filters = {}) {
  const db = getDb()
  const where = []
  const params = []

  if (filters.status) {
    where.push('status = ?')
    params.push(filters.status)
  }

  if (filters.city) {
    where.push('city = ?')
    params.push(filters.city)
  }

  if (filters.keyword) {
    where.push('(title LIKE ? OR company LIKE ? OR rawText LIKE ?)')
    params.push(`%${filters.keyword}%`, `%${filters.keyword}%`, `%${filters.keyword}%`)
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const page = filters.page || 1
  const pageSize = filters.pageSize || 20
  const offset = (page - 1) * pageSize

  const totalRow = db.prepare(`SELECT COUNT(*) as total FROM jobs ${whereClause}`).get(...params)
  const total = totalRow?.total || 0

  const rows = db
    .prepare(
      `SELECT * FROM jobs ${whereClause} ORDER BY datetime(createdAt) DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, offset)

  return {
    data: rows.map(serializeJob),
    total,
    page,
    pageSize,
  }
}

export function getJobById(id) {
  const db = getDb()
  const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id)
  return serializeJob(row)
}

export function createJob(input) {
  const db = getDb()
  const job = normalizeJob(input)
  db.prepare(INSERT_SQL).run(...values(job))
  return job
}

export function updateJob(id, patch) {
  const db = getDb()
  const existing = getJobById(id)
  if (!existing) return null

  const job = normalizeJob(patch, existing)
  db.prepare(
    `
      UPDATE jobs SET
        title = ?, company = ?, city = ?, salary = ?, education = ?,
        experience = ?, source = ?, sourceUrl = ?, rawText = ?,
        keywords = ?, matchScore = ?, status = ?, favorite = ?, updatedAt = ?
      WHERE id = ?
    `,
  ).run(
    job.title,
    job.company,
    job.city,
    job.salary,
    job.education,
    job.experience,
    job.source,
    job.sourceUrl,
    job.rawText,
    JSON.stringify(job.keywords || []),
    job.matchScore,
    job.status,
    job.favorite,
    job.updatedAt,
    job.id,
  )

  return getJobById(id)
}

export function upsertJob(input) {
  const db = getDb()
  const existing = findDuplicate(input)
  const job = normalizeJob(input, existing || {})

  if (!existing) {
    db.prepare(INSERT_SQL).run(...values(job))
    return { job, created: true }
  }

  db.prepare(
    `
      UPDATE jobs SET
        title = ?, company = ?, city = ?, salary = ?, education = ?,
        experience = ?, source = ?, sourceUrl = ?, rawText = ?,
        keywords = ?, matchScore = ?, status = ?, favorite = ?, updatedAt = ?
      WHERE id = ?
    `,
  ).run(
    job.title,
    job.company,
    job.city,
    job.salary,
    job.education,
    job.experience,
    job.source,
    job.sourceUrl,
    job.rawText,
    JSON.stringify(job.keywords || []),
    job.matchScore,
    job.status,
    job.favorite,
    job.updatedAt,
    job.id,
  )

  return { job, created: false }
}

export function importJobs(inputs) {
  if (!inputs.length) return { jobs: [], added: 0, updated: 0 }

  const db = getDb()
  const result = { jobs: [], added: 0, updated: 0 }

  const normalized = inputs.map((input) => normalizeJob(input))

  // Bulk duplicate check: one query for all (title, company, city) tuples
  const placeholders = normalized.map(() => '(?, ?, ?)').join(', ')
  const lookupParams = []
  for (const job of normalized) {
    lookupParams.push(job.title.toLowerCase(), job.company.toLowerCase(), (job.city || '').toLowerCase())
  }

  const existingRows = db
    .prepare(
      `SELECT id, lower(title) as ltitle, lower(company) as lcompany, lower(COALESCE(city, '')) as lcity
       FROM jobs WHERE (lower(title), lower(company), lower(COALESCE(city, ''))) IN (${placeholders})`,
    )
    .all(...lookupParams)

  const existingMap = new Map()
  for (const row of existingRows) {
    existingMap.set(`${row.ltitle}||${row.lcompany}||${row.lcity}`, row.id)
  }

  const insertStmt = db.prepare(INSERT_SQL)
  const updateStmt = db.prepare(
    `UPDATE jobs SET title = ?, company = ?, city = ?, salary = ?, education = ?,
       experience = ?, source = ?, sourceUrl = ?, rawText = ?,
       keywords = ?, matchScore = ?, status = ?, updatedAt = ?
     WHERE id = ?`,
  )

  for (const job of normalized) {
    const key = `${job.title.toLowerCase()}||${job.company.toLowerCase()}||${(job.city || '').toLowerCase()}`
    const existingId = existingMap.get(key)

    if (existingId) {
      job.id = existingId
      updateStmt.run(
        job.title, job.company, job.city, job.salary, job.education,
        job.experience, job.source, job.sourceUrl, job.rawText,
        JSON.stringify(job.keywords || []), job.matchScore, job.status,
        job.favorite, job.updatedAt, job.id,
      )
      result.updated += 1
    } else {
      insertStmt.run(...values(job))
      result.added += 1
    }

    result.jobs.push(getJobById(job.id))
  }

  return result
}

export function updateJobStatus(id, status) {
  const db = getDb()
  const now = new Date().toISOString()
  const result = db.prepare('UPDATE jobs SET status = ?, updatedAt = ? WHERE id = ?').run(status, now, id)

  if (!result.changes) return null
  return getJobById(id)
}

export function deleteJob(id) {
  const db = getDb()
  const result = db.prepare('DELETE FROM jobs WHERE id = ?').run(id)
  return result.changes > 0
}

function findDuplicate(input) {
  const db = getDb()
  const normalized = normalizeJob(input)
  const row = db
    .prepare(
      `
      SELECT * FROM jobs
      WHERE lower(title) = lower(?)
        AND lower(company) = lower(?)
        AND lower(COALESCE(city, '')) = lower(?)
      LIMIT 1
    `,
    )
    .get(normalized.title, normalized.company, normalized.city || '')

  return serializeJob(row)
}

function values(job) {
  const params = jobToDbParams(job)
  return [
    params.id,
    params.title,
    params.company,
    params.city,
    params.salary,
    params.education,
    params.experience,
    params.source,
    params.sourceUrl,
    params.rawText,
    params.keywords,
    params.matchScore,
    params.status,
    params.favorite,
    params.createdAt,
    params.updatedAt,
  ]
}
