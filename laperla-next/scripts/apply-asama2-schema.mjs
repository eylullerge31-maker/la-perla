#!/usr/bin/env node
/**
 * Aşama 2 şemasını uzak Supabase Postgres'e uygular.
 * Gerekli: .env.local içinde SUPABASE_DB_PASSWORD veya DATABASE_URL / SUPABASE_DB_URL
 *
 * Şifre: Supabase Dashboard → Project Settings → Database → Database password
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

const ASAMA2_MIGRATION_FILES = [
  '20240323120000_asama2_full_schema.sql',
  '20240323140000_asama2_complete.sql',
]

async function runAsama2Migrations(client) {
  for (const file of ASAMA2_MIGRATION_FILES) {
    const sqlPath = join(ROOT, 'supabase', 'migrations', file)
    const sql = readFileSync(sqlPath, 'utf-8')
    await client.query(sql)
    console.log('   ✓ ' + file)
  }
}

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

/**
 * Doğrudan host (db.*) çoğu projede yalnızca IPv6; Windows/Node'da ENOTFOUND olabiliyor.
 * Session pooler (IPv4). Yeni projelerde host bazen aws-1-REGION..., eskiler aws-0-...
 */
function buildPoolerUrl(region, awsGen) {
  const user = encodeURIComponent(`postgres.${projectRef}`)
  const pass = encodeURIComponent(dbPassword)
  const prefix = awsGen === 1 ? 'aws-1' : 'aws-0'
  return `postgresql://${user}:${pass}@${prefix}-${region}.pooler.supabase.com:5432/postgres`
}

function getConnectionString() {
  if (databaseUrl) return databaseUrl
  if (dbPassword) {
    const useDirect = process.env.SUPABASE_DB_DIRECT === 'true'
    if (useDirect) {
      return `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${projectRef}.supabase.co:5432/postgres`
    }
    // SUPABASE_POOLER_REGION → getPoolerCandidates() (aws-0 + aws-1 dener)
    return null
  }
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
  const auto = process.env.SUPABASE_POOLER_AUTO !== 'false'
  if (!auto) {
    const r0 = DEFAULT_POOLER_REGIONS[0]
    return [buildPoolerUrl(r0, 0), buildPoolerUrl(r0, 1)]
  }
  const urls = []
  for (const region of DEFAULT_POOLER_REGIONS) {
    urls.push(buildPoolerUrl(region, 0), buildPoolerUrl(region, 1))
  }
  return urls
}

async function main() {
  console.log('La Perla — Aşama 2 şeması (Supabase)\n')

  if (!databaseUrl && !dbPassword) {
    console.error('❌ Bağlantı bilgisi yok.')
    console.error('   .env.local: SUPABASE_DB_PASSWORD=... veya DATABASE_URL=...')
    console.error('   URI: Dashboard → Connect → Session pooler')
    process.exit(1)
  }

  const rawUrl = databaseUrl?.trim()
  if (rawUrl && /\[YOUR-PASSWORD\]/i.test(rawUrl)) {
    console.error('❌ DATABASE_URL içinde [YOUR-PASSWORD] şablonu kalmış.')
    console.error('   Supabase Connect → Session pooler → URI satırındaki gerçek "Copy" çıktısını kullan.')
    console.error('   Ya da DATABASE_URL satırını sil; sadece SUPABASE_DB_PASSWORD ile dene (aws-0/aws-1 pooler otomatik).')
    process.exit(1)
  }

  const connStr = getConnectionString()
  const candidates = getPoolerCandidates()
  const toTry = connStr ? [connStr] : candidates

  if (toTry.length === 0) {
    console.error('❌ Bağlantı dizesi oluşturulamadı.')
    process.exit(1)
  }

  let lastErr = null
  for (let i = 0; i < toTry.length; i++) {
    const cs = toTry[i]
    const client = new pg.Client({
      connectionString: cs,
      ssl: { rejectUnauthorized: false },
    })
    try {
      await client.connect()
      if (toTry.length > 1) {
        const m = cs.match(/aws-[01]-([^.]+)\.pooler/)
        console.log('✅ Bağlandı (pooler: ' + (m ? m[0].replace('.pooler', '') : '?') + ')\n')
      } else {
        console.log('✅ Veritabanına bağlandı\n')
      }
      await runAsama2Migrations(client)
      console.log('✅ Aşama 2 migration dosyaları uygulandı.\n')
      await client.end()
      return
    } catch (e) {
      lastErr = e
      await client.end().catch(() => {})
    }
  }

  // Pooler başarısızsa: doğrudan db host (çoğu projede yalnızca IPv6)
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
      console.log('   (IPv6 doğrudan bağlantı deneniyor: ' + host + ')\n')
      await direct.connect()
      console.log('✅ Veritabanına bağlandı (IPv6)\n')
      await runAsama2Migrations(direct)
      console.log('✅ Aşama 2 migration dosyaları uygulandı.\n')
      await direct.end()
      return
    } catch (e) {
      lastErr = e
      await direct.end().catch(() => {})
    }
  }

  console.error('❌ Bağlantı / SQL hatası:', lastErr?.message)
  if (lastErr?.message?.includes('password authentication')) {
    console.error('   → SUPABASE_DB_PASSWORD yanlış.')
  }
  if (lastErr?.message?.includes('Tenant or user not found') || lastErr?.message?.includes('ENOTFOUND')) {
    console.error('   → Connect → Session mode URI’yi kopyala → .env.local içine DATABASE_URL=... olarak yapıştır.')
  }
  process.exit(1)
}

main()
