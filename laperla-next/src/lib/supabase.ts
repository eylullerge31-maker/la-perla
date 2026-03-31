import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { createBrowserClient } from '@supabase/ssr'

function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  // Tarayıcıda mutlaka cookie tabanlı istemci kullanıyoruz.
  // Yoksa middleware/RLS için gerekli session client tarafında görünmeyebiliyor.
  if (typeof window !== 'undefined') return createBrowserClient(url, key, { isSingleton: false })
  return createClient(url, key)
}

/** Aynı istemci örneği (dokümantasyonla uyumlu isimlendirme) */
function getSupabaseClient(): SupabaseClient | null {
  return getSupabase()
}

export { getSupabase, getSupabaseClient }
