import { createServerClient } from '@supabase/ssr'
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'

export type AdminOk = {
  ok: true
  user: User
  adminClient: SupabaseClient
}

export type AdminFail = {
  ok: false
  response: NextResponse
}

/** Cookie oturumu + laperla_is_admin; yalnızca ardından service role istemcisi döner (RLS yazma sorunlarını aşar) */
export async function requireAdmin(request: NextRequest): Promise<AdminOk | AdminFail> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !anon) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Supabase ortam değişkenleri eksik' }, { status: 500 }),
    }
  }
  if (!service) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            'SUPABASE_SERVICE_ROLE_KEY tanımlı değil. Vercel / .env.local içine ekleyin (Dashboard → Settings → API → service_role).',
        },
        { status: 500 }
      ),
    }
  }

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: () => {},
    },
  })

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser()
  if (userErr || !user) {
    return { ok: false, response: NextResponse.json({ error: 'Oturum gerekli' }, { status: 401 }) }
  }

  const { data: isAdmin, error: rpcErr } = await supabase.rpc('laperla_is_admin')
  if (rpcErr || isAdmin !== true) {
    return { ok: false, response: NextResponse.json({ error: 'Admin yetkisi yok' }, { status: 403 }) }
  }

  const adminClient = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  return { ok: true, user, adminClient }
}
