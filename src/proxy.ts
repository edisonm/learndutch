import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secret = process.env.AUTH_SECRET;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (pathname === "/login") {
    const session = await verifySessionToken(token, secret);
    if (session) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  if (pathname === "/api/logout") return NextResponse.next();

  const session = await verifySessionToken(token, secret);
  if (session) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // PWA assets must stay public: the browser fetches the manifest and icons
  // before login, and the service worker must never be served a login redirect.
  matcher: [
    "/((?!_next|favicon.ico|sw.js|manifest.webmanifest|icons|apple-icon|offline).*)",
  ],
};
