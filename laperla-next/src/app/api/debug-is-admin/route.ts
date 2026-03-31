import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) {
    return NextResponse.json({ error: 'Supabase env eksik' }, { status: 500 })
  }

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
      },
    },
  })

  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser()

  let rpcResult: boolean | null = null
  let rpcError: string | null = null
  try {
    const { data, error } = await supabase.rpc('laperla_is_admin')
    if (error) {
      rpcError = error.message
    } else {
      rpcResult = data === true
    }
  } catch (e) {
    rpcError = e instanceof Error ? e.message : String(e)
  }

  return NextResponse.json({
    user: user
      ? {
          id: user.id,
          email: user.email,
          app_metadata: user.app_metadata,
          user_metadata: user.user_metadata,
        }
      : null,
    userError: userErr ? userErr.message : null,
    isAdminRpc: rpcResult,
    rpcError,
  })
}

