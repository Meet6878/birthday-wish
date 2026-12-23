// An early, optimistic redirect for admin pages when there is no session
// cookie at all, so a signed-out visit gets a real redirect before any page
// work. It is NOT the protection: every page, action and route checks the
// session on the server itself. Only GET page requests are redirected; server
// actions (POST) must reach the action so it can answer "signed-out" and the
// editor can keep her text.

import { NextResponse } from "next/server";

export function proxy(request) {
  if (request.method !== "GET" || request.cookies.has("bw_admin")) return NextResponse.next();
  const url = new URL("/admin/login", request.url);
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin", "/admin/wishes/:path*", "/admin/preview", "/admin/account"],
};
