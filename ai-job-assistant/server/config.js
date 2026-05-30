import 'dotenv/config'
import path from 'node:path'

const projectRoot = process.cwd()

export const config = {
  port: Number.parseInt(process.env.PORT || '8787', 10),
  dbPath: process.env.SQLITE_DB_PATH || path.join(projectRoot, 'data', 'jobradar.sqlite'),
  crawlerIntervalMinutes: Number.parseInt(process.env.CRAWLER_INTERVAL_MINUTES || '60', 10),
  crawlerMode: process.env.CRAWLER_MODE || 'mock',
  publicTestUrl: process.env.PUBLIC_TEST_URL || '',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
}
