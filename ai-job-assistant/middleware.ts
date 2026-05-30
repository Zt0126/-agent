import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || ""
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ""
const DATA_MODE = process.env.NEXT_PUBLIC_DATA_MODE

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (DATA_MODE === "demo" || DATA_MODE === "legacy") {
    return NextResponse.next()
  }

  if (!SUPABASE_URL || SUPABASE_URL.includes("your-project")) {
    return NextResponse.next()
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          request.cookies.set({ name, value, ...options })
        }
      },
    },
  })

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (pathname.startsWith("/auth") && session) {
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }

    if (pathname.startsWith("/admin")) {
      if (!session) {
        return NextResponse.redirect(new URL("/auth/login", request.url))
      }

      const [{ data: profile }, { data: membership }] = await Promise.all([
        supabase.from("profiles").select("role").eq("id", session.user.id).single(),
        supabase
          .from("organization_members")
          .select("role,status")
          .eq("user_id", session.user.id)
          .eq("status", "active")
          .in("role", ["org_admin", "platform_admin"])
          .limit(1)
          .maybeSingle(),
      ])

      const isPlatformAdmin = profile?.role === "admin" || membership?.role === "platform_admin"
      const isOrgAdmin = membership?.role === "org_admin"
      if (pathname.startsWith("/admin/organizations") && !isPlatformAdmin) {
        return NextResponse.redirect(new URL("/admin", request.url))
      }
      if (!isPlatformAdmin && !isOrgAdmin) {
        return NextResponse.redirect(new URL("/dashboard", request.url))
      }
    }

    const protectedPaths = ["/dashboard", "/positions", "/board", "/workspace", "/history", "/profile"]
    if (protectedPaths.some((path) => pathname.startsWith(path)) && !session) {
      return NextResponse.redirect(new URL("/auth/login", request.url))
    }
  } catch {
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|home|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
