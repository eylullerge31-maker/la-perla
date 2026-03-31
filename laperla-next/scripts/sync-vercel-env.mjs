/**
 * .env.local → Vercel Production (upsert: update veya add --force).
 * Aşama 4: RESEND_*, ORDER_ADMIN_EMAIL, NEXT_PUBLIC_ADMIN_WHATSAPP
 * Usage: npm run vercel:env
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { parse } from 'dotenv'
import { spawnSync } from 'child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const envPath = path.join(root, '.env.local')

/** @type {{ name: string, sensitive?: boolean, productionUrl?: string }[]} */
const DEFS = [
  { name: 'NEXT_PUBLIC_SUPABASE_URL' },
  { name: 'NEXT_PUBLIC_SUPABASE_ANON_KEY' },
  { name: 'SUPABASE_SERVICE_ROLE_KEY', sensitive: true },
  { name: 'NEXT_PUBLIC_STORAGE_PRODUCTS_BUCKET' },
  { name: 'NEXT_PUBLIC_SITE_URL' },
  { name: 'NEXT_PUBLIC_ADMIN_WHATSAPP' },
  { name: 'RESEND_FROM_EMAIL' },
  { name: 'ORDER_ADMIN_EMAIL' },
  { name: 'RESEND_API_KEY', sensitive: true },
]

const PRODUCTION_CANONICAL_SITE = 'https://laperla-next.vercel.app'

function upsert(name, value, target, sensitive) {
  const u = spawnSync(
    'npx',
    ['vercel', 'env', 'update', name, target, '--value', value, '--yes', ...(sensitive ? ['--sensitive'] : [])],
    { cwd: root, stdio: 'pipe', shell: true, encoding: 'utf8' }
  )
  if (u.status === 0) {
    console.log(`   ✓ güncellendi: ${name}`)
    return
  }
  const a = spawnSync(
    'npx',
    ['vercel', 'env', 'add', name, target, '--value', value, '--yes', '--force', ...(sensitive ? ['--sensitive'] : [])],
    { cwd: root, stdio: 'inherit', shell: true }
  )
  if (a.status !== 0) {
    console.error(`   ✗ başarısız: ${name}`)
    process.exit(1)
  }
  console.log(`   ✓ eklendi: ${name}`)
}

if (!fs.existsSync(envPath)) {
  console.error('Missing .env.local')
  process.exit(1)
}

const env = parse(fs.readFileSync(envPath, 'utf8'))
const target = 'production'

console.log('Vercel Production ortam değişkenleri (upsert)…\n')

for (const def of DEFS) {
  let v = env[def.name]
  if (v != null) v = String(v).trim()
  if (!v) {
    if (def.name === 'NEXT_PUBLIC_SITE_URL') {
      v = PRODUCTION_CANONICAL_SITE
      console.log(`   → ${def.name} (.env.local yok) varsayılan: ${v}`)
    } else {
      console.log(`   … atlandı (yok): ${def.name}`)
      continue
    }
  } else if (def.name === 'NEXT_PUBLIC_SITE_URL' && (v.includes('localhost') || v.includes('127.0.0.1'))) {
    v = PRODUCTION_CANONICAL_SITE
    console.log(`   → ${def.name} canlı için: ${v}`)
  }
  upsert(def.name, v, target, !!def.sensitive)
}

console.log('\nTamam. Eksik kalan satırları .env.local’e ekleyip tekrar çalıştırın.')
console.log('Önizleme (Preview) ortamı için Vercel panelinden kopyalayın veya dal bazlı env ekleyin.')
