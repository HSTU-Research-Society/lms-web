import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return response;
  }

  try {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]
        ) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        }
      }
    });

    // Fast local cookie check (0ms). Only hit Supabase Auth network when the JWT is near expiry.
    const {
      data: { session }
    } = await supabase.auth.getSession();

    const nowSec = Math.floor(Date.now() / 1000);
    if (session && session.expires_at && session.expires_at - nowSec < 60) {
      await supabase.auth.getUser();
    }
  } catch {
    // Never crash the page with 500 MIDDLEWARE_INVOCATION_FAILED
  }

  return response;
}

// Keep "/" completely cookie-free so Vercel Edge CDN caches the public landing page.
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/courses/:path*",
    "/profile/:path*",
    "/certificates/:path*",
    "/auth/:path*",
    "/api/lessons/:path*",
    "/api/assignments/:path*"
  ]
};
