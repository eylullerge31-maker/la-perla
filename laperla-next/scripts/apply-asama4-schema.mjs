#!/usr/bin/env node
/**
 * Aşama 4: place_order RPC, iptal, iade, admin RLS
 * Bağlantı: apply-asama2-schema.mjs ile aynı (.env.local)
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
const FILE = '20250324120000_asama4_place_order.sql'

const projectRef = process.env.SUPABASE_PROJECT_REF || 'vucqgbaqdbkauppsdwao'
const dbPassword = process.env.SUPABASE_DB_PASSWORD
const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL

const DEFAULT_POOLER_REGIONS = [
  'eu-central-1',
  'eu-west-1',
  'eu-west-2',
  'us-east-1',
  'us-west-1',
  'ap-south-1',
  'ap-southeast-1',
]

function buildPoolerUrl(region, awsGen) {
  const user = encodeURIComponent(`postgres.${projectRef}`)
  const pass = encodeURIComponent(dbPassword)
  const prefix = awsGen === 1 ? 'aws-1' : 'aws-0'
  return `postgresql://${user}:${pass}@${prefix}-${region}.pooler.supabase.com:5432/postgres`
}

function getConnectionString() {
  if (databaseUrl) return databaseUrl.trim()
  return null
}

function getPoolerCandidates() {
  if (databaseUrl || !dbPassword) return []
  if (process.env.SUPABASE_DB_DIRECT === 'true') return []
  if (process.env.SUPABASE_POOLER_REGION) {
    const r = process.env.SUPABASE_POOLER_REGION
    const gen = process.env.SUPABASE_POOLER_AWS === '0' ? 0 : 1
    return [buildPoolerUrl(r, gen), buildPoolerUrl(r, gen === 1 ? 0 : 1)]
  }
  const urls = []
  for (const region of DEFAULT_POOLER_REGIONS) {
    urls.push(buildPoolerUrl(region, 0), buildPoolerUrl(region, 1))
  }
  return urls
}

async function main() {
  console.log('La Perla — Aşama 4 migration\n')

  if (!databaseUrl && !dbPassword) {
    console.error('❌ SUPABASE_DB_PASSWORD veya DATABASE_URL gerekli.')
    process.exit(1)
  }

  const rawUrl = databaseUrl?.trim()
  if (rawUrl && /\[YOUR-PASSWORD\]/i.test(rawUrl)) {
    console.error('❌ DATABASE_URL şablon içeriyor.')
    process.exit(1)
  }

  const connStr = getConnectionString()
  const candidates = getPoolerCandidates()
  const toTry = connStr ? [connStr] : candidates

  const sql = readFileSync(join(ROOT, 'supabase', 'migrations', FILE), 'utf-8')

  let lastErr = null
  for (const cs of toTry) {
    const client = new pg.Client({
      connectionString: cs,
      ssl: { rejectUnauthorized: false },
    })
    try {
      await client.connect()
      console.log('✅ Bağlandı\n')
      await client.query(sql)
      console.log('   ✓ ' + FILE)
      console.log('\n✅ Aşama 4 uygulandı.\n')
      await client.end()
      return
    } catch (e) {
      lastErr = e
      await client.end().catch(() => {})
    }
  }

  if (dbPassword && !databaseUrl && process.env.SUPABASE_DB_DIRECT !== 'false') {
    const host = `db.${projectRef}.supabase.co`
    const direct = new pg.Client({
      host,
      port: 5432,
      user: 'postgres',
      password: dbPassword,
      database: 'postgres',
      ssl: { rejectUnauthorized: false },
      family: 6,
    })
    try {
      await direct.connect()
      await direct.query(sql)
      console.log('   ✓ ' + FILE)
      console.log('\n✅ Aşama 4 uygulandı.\n')
      await direct.end()
      return
    } catch (e) {
      lastErr = e
      await direct.end().catch(() => {})
    }
  }

  console.error('❌ Hata:', lastErr?.message)
  process.exit(1)
}

main()
