#!/usr/bin/env node
/**
 * Uzak Postgres’te Aşama 4 fonksiyonlarının varlığını kontrol eder.
 * Bağlantı: DATABASE_URL veya SUPABASE_DB_PASSWORD (.env.local)
 * Çıkış kodu: 0 = tamam, 1 = eksik veya bağlantı yok
 */
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

import pg from 'pg'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')

const projectRef = process.env.SUPABASE_PROJECT_REF || 'vucqgbaqdbkauppsdwao'
const dbPassword = process.env.SUPABASE_DB_PASSWORD
const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL

const REGIONS = [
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

function poolerCandidates() {
  if (databaseUrl || !dbPassword) return []
  if (process.env.SUPABASE_POOLER_REGION) {
    const r = process.env.SUPABASE_POOLER_REGION
    const gen = process.env.SUPABASE_POOLER_AWS === '0' ? 0 : 1
    return [buildPoolerUrl(r, gen), buildPoolerUrl(r, gen === 1 ? 0 : 1)]
  }
  const urls = []
  for (const region of REGIONS) {
    urls.push(buildPoolerUrl(region, 0), buildPoolerUrl(region, 1))
  }
  return urls
}

const NEED = ['place_order', 'cancel_own_order', 'request_order_return']

async function checkWithClient(client) {
  const { rows } = await client.query(
    `SELECT proname FROM pg_proc
     WHERE pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
       AND proname = ANY($1::text[])`,
    [NEED]
  )
  const found = new Set(rows.map((r) => r.proname))
  const missing = NEED.filter((n) => !found.has(n))
  return { missing }
}

async function main() {
  process.chdir(ROOT)

  if (!databaseUrl && !dbPassword) {
    console.log('⚠️  DATABASE_URL veya SUPABASE_DB_PASSWORD yok — kontrol atlandı.')
    console.log('   .env.local ekleyip: npm run check:asama4')
    process.exit(0)
  }

  const candidates = databaseUrl ? [databaseUrl.trim()] : poolerCandidates()
  let lastErr = null

  for (const cs of candidates) {
    const client = new pg.Client({ connectionString: cs, ssl: { rejectUnauthorized: false } })
    try {
      await client.connect()
      const { missing } = await checkWithClient(client)
      await client.end()
      if (missing.length === 0) {
        console.log('✅ Aşama 4 veritabanı: place_order, cancel_own_order, request_order_return mevcut.')
        process.exit(0)
      }
      console.log('❌ Aşama 4 eksik fonksiyonlar:', missing.join(', '))
      console.log('   Çalıştırın: npm run db:apply-asama4')
      process.exit(1)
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
      const { missing } = await checkWithClient(direct)
      await direct.end()
      if (missing.length === 0) {
        console.log('✅ Aşama 4 veritabanı hazır.')
        process.exit(0)
      }
      console.log('❌ Eksik:', missing.join(', '), '→ npm run db:apply-asama4')
      process.exit(1)
    } catch (e) {
      lastErr = e
      await direct.end().catch(() => {})
    }
  }

  console.log('❌ Veritabanına bağlanılamadı:', lastErr?.message || lastErr)
  process.exit(1)
}

main()
