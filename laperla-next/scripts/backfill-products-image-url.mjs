#!/usr/bin/env node
/**
 * products.image_url ← product_images birincil görsel (tek seferlik backfill)
 * DATABASE_URL veya SUPABASE_DB_PASSWORD (.env.local) gerekir
 */
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

import pg from 'pg'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const MIGRATION = '20260331120000_backfill_products_image_url.sql'

const projectRef = process.env.SUPABASE_PROJECT_REF || 'vucqgbaqdbkauppsdwao'
const dbPassword = process.env.SUPABASE_DB_PASSWORD
const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL

const REGIONS = ['eu-central-1', 'eu-west-1', 'eu-west-2', 'us-east-1', 'us-west-1', 'ap-south-1', 'ap-southeast-1']

function buildPoolerUrl(region, awsGen) {
  const user = encodeURIComponent(`postgres.${projectRef}`)
  const pass = encodeURIComponent(dbPassword)
  const prefix = awsGen === 1 ? 'aws-1' : 'aws-0'
  return `postgresql://${user}:${pass}@${prefix}-${region}.pooler.supabase.com:5432/postgres`
}

function poolerCandidates() {
  if (databaseUrl || !dbPassword) return []
  if (process.env.SUPABASE_POOLER_REGION) {
    const r = process.env.SUPABASE_POOLER_REGION
    const gen = process.env.SUPABASE_POOLER_AWS === '0' ? 0 : 1
    return [buildPoolerUrl(r, gen), buildPoolerUrl(r, gen === 1 ? 0 : 1)]
  }
  const urls = []
  for (const region of REGIONS) urls.push(buildPoolerUrl(region, 0), buildPoolerUrl(region, 1))
  return urls
}

async function main() {
  process.chdir(ROOT)
  if (!databaseUrl && !dbPassword) {
    console.error('❌ DATABASE_URL veya SUPABASE_DB_PASSWORD yok; SQL’i Supabase Dashboard’dan çalıştırın.')
    process.exit(1)
  }
  const sql = readFileSync(join(ROOT, 'supabase', 'migrations', MIGRATION), 'utf-8')
  const toTry = databaseUrl ? [databaseUrl.trim()] : poolerCandidates()
  let lastErr = null

  for (const cs of toTry) {
    const client = new pg.Client({ connectionString: cs, ssl: { rejectUnauthorized: false } })
    try {
      await client.connect()
      const r = await client.query(sql)
      console.log('✅ Backfill uygulandı:', MIGRATION)
      if (r.rowCount != null) console.log('   Güncellenen satır (UPDATE):', r.rowCount)
      await client.end()
      return
    } catch (e) {
      lastErr = e
      await client.end().catch(() => {})
    }
  }

  if (dbPassword && !databaseUrl && process.env.SUPABASE_DB_DIRECT !== 'false') {
    const direct = new pg.Client({
      host: `db.${projectRef}.supabase.co`,
      port: 5432,
      user: 'postgres',
      password: dbPassword,
      database: 'postgres',
      ssl: { rejectUnauthorized: false },
      family: 6,
    })
    try {
      await direct.connect()
      const r = await direct.query(sql)
      console.log('✅ Backfill uygulandı (direct):', MIGRATION)
      if (r.rowCount != null) console.log('   Güncellenen satır:', r.rowCount)
      await direct.end()
      return
    } catch (e) {
      lastErr = e
      await direct.end().catch(() => {})
    }
  }

  console.error('❌', lastErr?.message)
  process.exit(1)
}

main()
