import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from '../server/config.js'
import { getDb } from '../server/db.js'
import { importJobs } from '../server/repositories/jobRepository.js'
import { parseCsv } from '../server/parsers/csvParser.js'
import { parseJobText } from '../server/parsers/textParser.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')
const mockCsvPath = path.join(projectRoot, 'data', 'mock-jobs.csv')

// Compliance: this scheduler is intentionally limited to local mock data or a
// public test URL configured by the developer. Do not bypass login, captcha,
// tokens, robots.txt, paywalls, rate limits, or any anti-scraping mechanism.

let consecutiveFailures = 0

export async function runCrawlerOnce() {
  getDb()

  const text =
    config.crawlerMode === 'public-test' && config.publicTestUrl
      ? await fetchPublicTestPage(config.publicTestUrl)
      : await fs.readFile(mockCsvPath, 'utf8')

  const jobs = looksLikeCsv(text) ? parseCsv(text) : [parseJobText(text)]
  const result = importJobs(jobs)

  console.log(
    `Crawler finished: ${result.added} added, ${result.updated} updated, ${result.jobs.length} processed.`,
  )

  consecutiveFailures = 0
  return result
}

export function startScheduler() {
  const intervalMs = Math.max(1, config.crawlerIntervalMinutes) * 60 * 1000
  let timer

  runCrawlerOnce().catch((error) => {
    console.error('Initial crawler run failed:', error)
    consecutiveFailures++
  })

  timer = setInterval(() => {
    runCrawlerOnce().catch((error) => {
      console.error('Scheduled crawler run failed:', error)
      consecutiveFailures++
      if (consecutiveFailures >= 3) {
        console.error('Crawler: 3 consecutive failures — pausing scheduler.')
        clearInterval(timer)
      }
    })
  }, intervalMs)

  const shutdown = (signal) => {
    console.log(`Crawler: received ${signal}, shutting down.`)
    clearInterval(timer)
    process.exit(0)
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))

  return timer
}

async function fetchPublicTestPage(url) {
  const parsedUrl = new URL(url)
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('PUBLIC_TEST_URL must be http or https')
  }

  return withRetry(async () => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30_000)

    try {
      const response = await fetch(parsedUrl, {
        signal: controller.signal,
        headers: {
          'user-agent': 'JobRadarAI/0.1 compliance-demo',
        },
      })

      if (!response.ok) {
        throw new Error(`Public test page request failed: ${response.status}`)
      }

      return response.text()
    } finally {
      clearTimeout(timeout)
    }
  })
}

async function withRetry(fn, maxRetries = 3) {
  let lastError
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err
      if (attempt < maxRetries) {
        const delay = 1000 * 2 ** attempt
        console.warn(`Crawler retry ${attempt + 1}/${maxRetries} after ${delay}ms: ${err.message}`)
        await new Promise((r) => setTimeout(r, delay))
      }
    }
  }
  throw lastError
}

function looksLikeCsv(text) {
  const firstLine = String(text ?? '').split(/\r?\n/)[0] || ''
  return firstLine.includes(',') && /title|岗位|company|公司/i.test(firstLine)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--once')) {
    runCrawlerOnce().then(
      () => process.exit(0),
      (err) => {
        console.error(err)
        process.exit(1)
      },
    )
  } else {
    startScheduler()
  }
}
