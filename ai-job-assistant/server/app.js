import crypto from 'node:crypto'
import compression from 'compression'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import morgan from 'morgan'
import { JOB_STATUS_OPTIONS } from './jobs.js'
import {
  createJob,
  deleteJob,
  getJobById,
  importJobs,
  listJobs,
  updateJob,
  updateJobStatus,
} from './repositories/jobRepository.js'
import { parseCsv } from './parsers/csvParser.js'
import { parseJobText } from './parsers/textParser.js'
import { createAnalyzeRoute } from './routes/analyze.js'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(compression())
  app.use(morgan('short'))
  app.use(cors())
  app.use(express.json({ limit: '2mb' }))
  app.use(express.urlencoded({ extended: true }))

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 500,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests, please try again later.' },
    }),
  )

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, service: 'jobradar-api' })
  })

  app.get('/api/jobs', async (req, res, next) => {
    try {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
      const pageSize = Math.min(100, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 20))
      const result = await listJobs({
        status: req.query.status,
        city: req.query.city,
        keyword: req.query.keyword,
        page,
        pageSize,
      })
      res.json(result)
    } catch (error) {
      next(error)
    }
  })

  app.get('/api/jobs/:id', async (req, res, next) => {
    try {
      const job = await getJobById(req.params.id)
      if (!job) return res.status(404).json({ error: 'Job not found' })
      return res.json({ data: job })
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/jobs', async (req, res, next) => {
    try {
      const job = await createJob(req.body || {})
      return res.status(201).json({ data: job })
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/jobs/import-text', express.text({ type: ['text/*'] }), async (req, res, next) => {
    try {
      const rawText = typeof req.body === 'string' ? req.body : req.body?.rawText || req.body?.text
      if (!rawText?.trim()) return res.status(400).json({ error: 'rawText is required' })

      // Compliance: this endpoint only accepts user-provided text. It must not be used to
      // bypass login, captcha, token checks, robots.txt, rate limits, or anti-scraping controls.
      const parsedJob = parseJobText(rawText)
      const result = await importJobs([parsedJob])
      return res.status(201).json({ data: result })
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/jobs/import-csv', express.text({ type: ['text/*'] }), async (req, res, next) => {
    try {
      const csvText = typeof req.body === 'string' ? req.body : req.body?.csvText || req.body?.csv
      if (!csvText?.trim()) return res.status(400).json({ error: 'csvText is required' })

      // Compliance: CSV import is limited to data supplied by the user or a permitted
      // public test source. No authenticated, protected, or anti-bot content is fetched here.
      const parsedJobs = parseCsv(csvText)
      if (!parsedJobs.length) return res.status(400).json({ error: 'No valid CSV rows found' })

      const result = await importJobs(parsedJobs)
      return res.status(201).json({ data: result })
    } catch (error) {
      return next(error)
    }
  })

  app.patch('/api/jobs/:id', async (req, res, next) => {
    try {
      const job = updateJob(req.params.id, req.body || {})
      if (!job) return res.status(404).json({ error: 'Job not found' })
      return res.json({ data: job })
    } catch (error) {
      return next(error)
    }
  })

  app.patch('/api/jobs/:id/status', async (req, res, next) => {
    try {
      const { status } = req.body || {}
      if (!JOB_STATUS_OPTIONS.includes(status)) {
        return res.status(400).json({
          error: 'Invalid status',
          allowed: JOB_STATUS_OPTIONS,
        })
      }

      const job = await updateJobStatus(req.params.id, status)
      if (!job) return res.status(404).json({ error: 'Job not found' })
      return res.json({ data: job })
    } catch (error) {
      return next(error)
    }
  })

  app.delete('/api/jobs/:id', async (req, res, next) => {
    try {
      const deleted = await deleteJob(req.params.id)
      if (!deleted) return res.status(404).json({ error: 'Job not found' })
      return res.status(204).send()
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/analyze', createAnalyzeRoute)

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    const requestId = crypto.randomUUID?.() || Date.now().toString(36)
    console.error(`[${requestId}] ${error.message}`, error.stack)
    return res.status(500).json({ error: 'Internal server error', requestId })
  })

  return app
}
