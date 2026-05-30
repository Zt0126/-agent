import { createApp } from './app.js'
import { config } from './config.js'
import { getDb } from './db.js'

getDb()

const app = createApp()

app.listen(config.port, () => {
  console.log(`JobRadar API listening on http://localhost:${config.port}`)
})
