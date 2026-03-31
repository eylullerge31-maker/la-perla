/** Push a single key from .env.local to Vercel targets. Usage: node scripts/push-one-vercel-env.mjs KEY [production|preview|...] */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { parse } from 'dotenv'
import { spawnSync } from 'child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const key = process.argv[2]
const target = process.argv[3] || 'production'

if (!key) {
  console.error('Usage: node scripts/push-one-vercel-env.mjs KEY [production|preview]')
  process.exit(1)
}

const env = parse(fs.readFileSync(path.join(root, '.env.local'), 'utf8'))
const value = env[key]
if (value == null || String(value).trim() === '') {
  console.error(`Missing ${key} in .env.local`)
  process.exit(1)
}

const r = spawnSync(
  'npx',
  ['vercel', 'env', 'add', key, target, '--value', String(value).trim(), '--yes'],
  { cwd: root, stdio: 'inherit', shell: true }
)
process.exit(r.status ?? 1)
