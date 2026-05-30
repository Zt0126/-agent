import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { config } from './config.js'

let db

export function getDb() {
  if (!db) {
    fs.mkdirSync(path.dirname(config.dbPath), { recursive: true })
    db = new DatabaseSync(config.dbPath)
    db.exec('PRAGMA journal_mode = WAL;')
    db.exec('PRAGMA foreign_keys = ON;')
    migrate(db)
  }

  return db
}

function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      city TEXT,
      salary TEXT,
      education TEXT,
      experience TEXT,
      source TEXT,
      sourceUrl TEXT,
      rawText TEXT,
      keywords TEXT DEFAULT '[]',
      matchScore INTEGER DEFAULT 0,
      status TEXT DEFAULT 'not_applied',
      favorite INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(createdAt DESC);
    CREATE INDEX IF NOT EXISTS idx_jobs_city ON jobs(city);
    CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
  `)
}
