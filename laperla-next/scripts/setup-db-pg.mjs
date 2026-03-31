#!/usr/bin/env node
/**
 * La Perla - Veritabanı Kurulumu (pg ile)
 * SUPABASE_DB_PASSWORD veya DATABASE_URL gerekli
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

const projectRef = process.env.SUPABASE_PROJECT_REF || 'vucqgbaqdbkauppsdwao'
const dbPassword = process.env.SUPABASE_DB_PASSWORD
const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL

function getConnectionString() {
  if (databaseUrl) return databaseUrl
  if (dbPassword) {
    return `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.${projectRef}.supabase.co:5432/postgres`
  }
  return null
}

async function main() {
  console.log('🌸 La Perla - Veritabanı Kurulumu (pg)\n')

  const connStr = getConnectionString()
  if (!connStr) {
    console.log('❌ SUPABASE_DB_PASSWORD veya DATABASE_URL gerekli!')
    console.log('   Dashboard → Project Settings → Database → Connection string')
    console.log('   .env.local: SUPABASE_DB_PASSWORD=your-password')
    process.exit(1)
  }

  const client = new pg.Client({ connectionString: connStr, ssl: { rejectUnauthorized: false } })
  try {
    await client.connect()
    console.log('✅ Veritabanına bağlandı\n')

    const sqlPath = join(ROOT, 'supabase', 'migrations', '20240323000000_initial_schema.sql')
    const sql = readFileSync(sqlPath, 'utf-8')

    await client.query(sql)
    console.log('✅ Tablolar ve örnek ürünler oluşturuldu\n')
  } catch (e) {
    if (e.message?.includes('already exists')) {
      console.log('✅ Tablolar zaten mevcut\n')
    } else {
      console.error('❌ Hata:', e.message)
      process.exit(1)
    }
  } finally {
    await client.end()
  }
}

main()
