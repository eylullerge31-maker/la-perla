import type { User } from '@supabase/supabase-js'

export function userIsAdmin(user: User | null | undefined): boolean {
  if (!user) return false
  const a = user.app_metadata?.role
  const u = user.user_metadata?.role
  return a === 'admin' || u === 'admin'
}
