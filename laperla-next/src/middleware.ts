import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) {
    return supabaseResponse
  }

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const isAdmin = async () => {
    try {
      const { data, error } = await supabase.rpc('laperla_is_admin')
      if (error) return null
      return data === true
    } catch {
      return null
    }
  }

  const path = request.nextUrl.pathname

  if (path.startsWith('/admin')) {
    if (path === '/admin/giris') {
      if (user) {
        const adminFromRpc = await isAdmin()
        if (adminFromRpc === true || (adminFromRpc === null && (user.app_metadata?.role ?? user.user_metadata?.role) === 'admin')) {
          const target = request.nextUrl.searchParams.get('redirect') || '/admin'
          if (target.startsWith('/admin')) {
            return NextResponse.redirect(new URL(target, request.url))
          }
          return NextResponse.redirect(new URL('/admin', request.url))
        }
      }
      return supabaseResponse
    }

    if (!user) {
      const u = request.nextUrl.clone()
      u.pathname = '/admin/giris'
      u.searchParams.set('redirect', path)
      return NextResponse.redirect(u)
    }

    const adminFromRpc = await isAdmin()
    const role = user.app_metadata?.role ?? user.user_metadata?.role
    if (adminFromRpc === false || (adminFromRpc === null && role !== 'admin')) {
      return NextResponse.redirect(new URL('/hesabim', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/admin/:path*'],
}
