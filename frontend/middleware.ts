import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const protectedPrefixes = ["/dashboard", "/owner", "/professional", "/staff", "/verify-phone", "/verification"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next();
  }
  if (request.cookies.has("ubuild_session")) return NextResponse.next();
  const next = `${pathname}${search}`;
  return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, request.url));
}

export const config = { matcher: ["/dashboard/:path*", "/owner/:path*", "/professional/:path*", "/staff/:path*", "/verify-phone", "/verification/:path*"] };
