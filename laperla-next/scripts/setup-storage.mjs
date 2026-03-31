#!/usr/bin/env node
/**
 * La Perla — Storage bucket’ları (Aşama 2)
 * SUPABASE_SERVICE_ROLE_KEY + NEXT_PUBLIC_SUPABASE_URL gerekli
 */

import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const productsBucket =
  process.env.NEXT_PUBLIC_STORAGE_PRODUCTS_BUCKET || 'product-images'

const BUCKETS = [
  { id: productsBucket, public: true },
  { id: 'products', public: true },
  { id: 'categories', public: true },
  { id: 'avatars', public: true },
]

async function main() {
  console.log('La Perla — Storage (Aşama 2)\n')

  if (!url || !serviceKey) {
    console.error('❌ NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.')
    process.exit(1)
  }

  const supabase = createClient(url, serviceKey)

  for (const b of BUCKETS) {
    const { error } = await supabase.storage.createBucket(b.id, { public: b.public })
    if (error && !String(error.message).toLowerCase().includes('already exists')) {
      console.error(`❌ Bucket "${b.id}":`, error.message)
      process.exit(1)
    }
    console.log(`✅ ${b.id} (${b.public ? 'public' : 'private'})`)
  }

  console.log('\nPolitikalar: supabase/migrations/20240323140000_asama2_complete.sql (storage.objects)')
}

main()
