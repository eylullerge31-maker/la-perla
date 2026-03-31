#!/usr/bin/env node
/**
 * La Perla - Supabase Tam Otomatik Kurulum
 * 
 * Gereksinim: Supabase hesabınızda PAT (Personal Access Token)
 * Oluştur: https://supabase.com/dashboard/account/tokens
 * 
 * Kullanım: 
 *   SUPABASE_ACCESS_TOKEN=sbp_xxx node scripts/setup-supabase.mjs
 *   veya .env.local içine SUPABASE_ACCESS_TOKEN ekleyip: node scripts/setup-supabase.mjs
 */

import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()
import { readFileSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')

const API = 'https://api.supabase.com/v1'
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN

async function api(method, path, body) {
  const url = path.startsWith('http') ? path : `${API}${path}`
  const res = await fetch(url, {
    method,
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      ...(body ? {} : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`API ${method} ${path}: ${res.status} ${txt}`)
  }
  return res.json().catch(() => ({}))
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

async function main() {
  console.log('🌸 La Perla - Supabase Kurulum\n')

  if (!TOKEN) {
    console.log('❌ SUPABASE_ACCESS_TOKEN gerekli!')
    console.log('   1. https://supabase.com/dashboard/account/tokens')
    console.log('   2. "Generate new token" → İsim ver → Oluştur')
    console.log('   3. .env.local dosyasına ekle: SUPABASE_ACCESS_TOKEN=sbp_xxx')
    console.log('   4. Tekrar çalıştır: node scripts/setup-supabase.mjs')
    process.exit(1)
  }

  let projectRef = process.env.SUPABASE_PROJECT_REF
  let dbPassword = process.env.SUPABASE_DB_PASSWORD

  const preferredRef = process.env.SUPABASE_PROJECT_REF
  if (!projectRef) {
    console.log('📋 Mevcut projeler kontrol ediliyor...')
    const projects = await api('GET', '/projects')
    const active = projects.filter(p => p.status === 'ACTIVE_HEALTHY')
    const match = preferredRef ? active.find(p => p.ref === preferredRef) : null
    const p = match || active[0]
    if (p) {
      projectRef = p.ref
      console.log(`✅ Proje: ${p.name} (${p.ref})\n`)
    }
  }

  if (!projectRef) {
    console.log('🆕 Yeni proje oluşturuluyor...')
    const orgs = await api('GET', '/organizations')
    if (!orgs?.length) {
      console.log('❌ Organizasyon bulunamadı. supabase.com\'da bir proje oluşturun.')
      process.exit(1)
    }
    const org = orgs[0]
    dbPassword = dbPassword || 'LaPerla' + Math.random().toString(36).slice(-8)
    
    const proj = await api('POST', '/projects', {
      name: 'laperla',
      organization_slug: org.slug,
      db_pass: dbPassword,
      region: 'eu-central-1',
    })
    projectRef = proj.ref
    console.log(`   Proje oluşturuldu: ${proj.ref}`)
    console.log('   ⏳ Proje hazırlanıyor (2-3 dk)...')
    
    for (let i = 0; i < 40; i++) {
      await sleep(15000)
      const status = await api('GET', `/projects/${projectRef}`)
      console.log(`   Durum: ${status.status}`)
      if (status.status === 'ACTIVE_HEALTHY') break
      if (i === 39) {
        console.log('❌ Proje zaman aşımı. Birkaç dakika sonra tekrar deneyin.')
        process.exit(1)
      }
    }
    console.log('✅ Proje hazır!\n')
  }

  const url = `https://${projectRef}.supabase.co`
  
  console.log('🔑 API anahtarları alınıyor...')
  const keysRes = await fetch(`${API}/projects/${projectRef}/api-keys?reveal=true`, {
    headers: { 'Authorization': `Bearer ${TOKEN}` },
  })
  const keys = await keysRes.json()
  const anonKey = keys.find(k => k.name === 'anon')?.api_key
  const serviceKey = keys.find(k => k.name === 'service_role')?.api_key

  if (!anonKey || !serviceKey) {
    console.log('❌ API anahtarları alınamadı. Proje henüz hazır olmayabilir.')
    process.exit(1)
  }

  console.log('📊 Veritabanı tabloları oluşturuluyor...')
  const sqlPath = join(ROOT, 'supabase', 'migrations', '001_initial_schema.sql')
  const sql = readFileSync(sqlPath, 'utf-8')
  
  const queryRes = await fetch(`${API}/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  })
  
  if (!queryRes.ok) {
    const err = await queryRes.text()
    if (err.includes('already exists')) {
      console.log('   Tablolar zaten mevcut (devam ediliyor)')
    } else {
      console.log('❌ SQL hatası:', err)
      process.exit(1)
    }
  } else {
    console.log('✅ Tablolar oluşturuldu')
  }

  console.log('📦 Storage bucket oluşturuluyor...')
  const { createClient } = await import('@supabase/supabase-js')
  const supabase = createClient(url, serviceKey)
  const { error: bucketErr } = await supabase.storage.createBucket('product-images', { public: true })
  if (bucketErr && !bucketErr.message?.includes('already exists')) {
    console.log('   Storage uyarısı:', bucketErr.message)
  } else {
    console.log('✅ product-images bucket hazır')
  }

  const envContent = `# La Perla - Supabase (otomatik oluşturuldu)
NEXT_PUBLIC_SUPABASE_URL=${url}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${anonKey}
${dbPassword ? `# DB şifresi (yedek): ${dbPassword}` : ''}
`

  const envPath = join(ROOT, '.env.local')
  writeFileSync(envPath, envContent)
  console.log('\n✅ .env.local oluşturuldu/güncellendi')

  console.log('\n🎉 Kurulum tamamlandı!')
  console.log('   npm run dev ile başlatın.')
}

main().catch(e => {
  console.error('Hata:', e.message)
  process.exit(1)
})
