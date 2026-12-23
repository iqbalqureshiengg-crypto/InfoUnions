import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs before every admin, member-account and vendor-portal request. It
 * refreshes the login session cookie so people stay signed in, and sends
 * signed-out visitors to the right sign-in page. The real permission checks
 * happen on the server in each page and action (see src/lib/auth.ts and
 * src/lib/member-auth.ts) and in the database itself (Row Level Security).
 */
const PUBLIC_PATHS = ["/admin/login", "/account/login", "/account/register", "/account/request-access", "/account/forgot-password", "/account/set-password", "/vendor-portal/login"];

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  if (!user && !PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const loginUrl = request.nextUrl.clone();
    const isMember = pathname === "/account" || pathname.startsWith("/account/");
    loginUrl.pathname = isMember ? "/account/login" : pathname.startsWith("/vendor-portal") ? "/vendor-portal/login" : "/admin/login";
    loginUrl.search = "";
    if (isMember && pathname !== "/account") loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // These pages are private: never cache them or let search engines index them.
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/account/:path*", "/vendor-portal/:path*"],
};
