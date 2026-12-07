import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 name for the middleware file convention. Guards the admin area;
 * every admin API handler verifies the JWT again before doing any work.
 */
const SESSION_COOKIE = "paint_admin_session";

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/admin/login" || pathname === "/api/admin/login") {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  let authenticated = false;

  if (secret && token) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
        algorithms: ["HS256"],
      });
      authenticated = typeof payload.sub === "string" && payload.sub.length > 0;
    } catch {
      authenticated = false;
    }
  }

  if (authenticated) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const login = new URL("/admin/login", request.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}
