import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type CatalogSupabase = {
  client: SupabaseClient
  /** true ise RLS bypass + storage imzalı URL üretilebilir */
  usesServiceRole: boolean
}

/** Sunucu tarafı vitrin verisi: önce service role, yoksa anon (sadece sunucuda kullan) */
export function getCatalogSupabase(): CatalogSupabase | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !anon) return null

  const opts = { auth: { persistSession: false, autoRefreshToken: false } } as const

  if (service && service.length > 20) {
    return { client: createClient(url, service, opts), usesServiceRole: true }
  }
  return { client: createClient(url, anon, opts), usesServiceRole: false }
}
