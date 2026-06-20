import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isAuthed = Boolean(req.auth);
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isProtectedApp =
    pathname.startsWith("/profiles") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/plans") ||
    pathname.startsWith("/track") ||
    pathname.startsWith("/stats");

  if (isProtectedApp && !isAuthed) {
    const login = new URL("/login", req.url);
    login.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(login);
  }

  if (isAuthPage && isAuthed) {
    return NextResponse.redirect(new URL("/profiles", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/profiles/:path*",
    "/onboarding/:path*",
    "/dashboard/:path*",
    "/plans/:path*",
    "/track/:path*",
    "/stats/:path*",
    "/login",
    "/register",
  ],
};
