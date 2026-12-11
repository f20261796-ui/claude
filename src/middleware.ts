import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/** Keeps the admin's Supabase Auth session fresh. Authorization itself happens server-side in each admin page/action. */
const STARLIT = process.env.NEXT_PUBLIC_BRAND === "starlit";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Starlit deployment: its pages live at the site root
  if (STARLIT && (pathname === "/" || pathname === "/create" || /^\/(pay|status)\/[^/]+$/.test(pathname))) {
    const url = request.nextUrl.clone();
    url.pathname = "/love" + (pathname === "/" ? "" : pathname);
    return NextResponse.rewrite(url);
  }
  if (!pathname.startsWith("/admin")) return NextResponse.next();

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  if (!data.user && !request.nextUrl.pathname.startsWith("/admin/login")) {
    const to = request.nextUrl.clone();
    to.pathname = "/admin/login";
    to.search = "";
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = { matcher: ["/", "/create", "/pay/:path*", "/status/:path*", "/admin/:path*"] };
