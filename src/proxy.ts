import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import { BUYER_COOKIE_NAME, verifyBuyerSessionToken } from "@/lib/buyer-auth";

// Gates /admin/:path* behind the signed admin session cookie (FR-7.6), and
// /account/:path* behind the signed buyer session cookie. The admin/buyer
// login pages themselves must stay reachable so each can sign in at all.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const session = verifySessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (!session) {
      const loginUrl = new URL("/admin/login", request.url);
      if (pathname !== "/admin") loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/account")) {
    const session = verifyBuyerSessionToken(request.cookies.get(BUYER_COOKIE_NAME)?.value);
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};
