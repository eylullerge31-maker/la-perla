#!/usr/bin/env node
/**
 * La Perla - Tek Komutla Tam Kurulum
 * PAT, DB şifresi veya manuel SQL ile çalışır
 */

import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

import { spawn } from 'child_process'
import { readFileSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF || 'vucqgbaqdbkauppsdwao'

const SQL_EDITOR_URL = `https://supabase.com/dashboard/project/${PROJECT_REF}/sql/new`

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { stdio: 'inherit', shell: true, ...opts })
    proc.on('close', code => (code === 0 ? resolve() : reject(new Error(`Exit ${code}`))))
  })
}

async function main() {
  console.log('🌸 La Perla - Tam Kurulum\n')

  const hasPAT = !!process.env.SUPABASE_ACCESS_TOKEN
  const hasDBPass = !!process.env.SUPABASE_DB_PASSWORD
  const hasDbUrl = !!(process.env.DATABASE_URL || process.env.SUPABASE_DB_URL)

  if (hasPAT) {
    console.log('📌 PAT ile kurulum yapılıyor...\n')
    try {
      await run('node', [join(__dirname, 'setup-supabase.mjs')])
      console.log('\n✅ Kurulum tamamlandı!')
      return
    } catch (e) {
      console.log('\n❌ PAT kurulumu başarısız, diğer yöntem deneniyor...\n')
    }
  }

  if (hasDBPass || hasDbUrl) {
    console.log('📌 Veritabanı bağlantısı ile kurulum yapılıyor...\n')
    try {
      await run('node', [join(__dirname, 'setup-db-pg.mjs')])
      console.log('📦 Storage için service_role key gerekli.')
      console.log('   SUPABASE_SERVICE_ROLE_KEY ekleyip: node scripts/setup-storage.mjs\n')
      return
    } catch (e) {
      console.log('\n❌ DB kurulumu başarısız.\n')
    }
  }

  // Supabase CLI db push (DB password ile)
  if (hasDBPass) {
    const dbUrl = `postgresql://postgres:${encodeURIComponent(process.env.SUPABASE_DB_PASSWORD)}@db.${PROJECT_REF}.supabase.co:5432/postgres`
    console.log('📌 Supabase CLI ile migration push deneniyor...\n')
    try {
      await run('npx', ['supabase', 'db', 'push', '--db-url', dbUrl], { cwd: ROOT })
      console.log('\n✅ Tablolar oluşturuldu!')
      return
    } catch (e) {
      console.log('\n❌ db push başarısız.\n')
    }
  }

  // Manuel kurulum
  console.log('⚠️ Otomatik kurulum için bir credential ekleyin:\n')
  console.log('1) PAT (tavsiye):')
  console.log('   https://supabase.com/dashboard/account/tokens')
  console.log('   .env.local: SUPABASE_ACCESS_TOKEN=sbp_xxx\n')
  console.log('2) DB şifresi:')
  console.log('   Dashboard → Project Settings → Database')
  console.log('   .env.local: SUPABASE_DB_PASSWORD=your-password\n')
  console.log('3) Manuel SQL:')
  console.log('   Aşağıdaki linke tıklayın, SQL\'i yapıştırıp çalıştırın:\n')
  console.log(`   ${SQL_EDITOR_URL}\n`)

  const sqlPath = join(ROOT, 'supabase', 'migrations', '001_initial_schema.sql')
  let sql = ''
  try {
    sql = readFileSync(join(ROOT, 'supabase', 'migrations', '20240323000000_initial_schema.sql'), 'utf-8')
  } catch {
    sql = readFileSync(sqlPath, 'utf-8')
  }

  const outPath = join(ROOT, 'KURULUM_SQL.sql')
  writeFileSync(outPath, sql)
  console.log(`   SQL dosyası: ${outPath}\n`)

  // Tarayıcıda SQL Editor aç
  try {
    const { exec } = await import('child_process')
    exec(`start "" "${SQL_EDITOR_URL}"`)
    console.log('   Tarayıcıda SQL Editor açıldı.')
  } catch {}

  console.log('\n   Sonra: npm run dev')
}

main().catch(e => {
  console.error(e.message)
  process.exit(1)
})
