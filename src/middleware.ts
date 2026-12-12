import { NextResponse, NextRequest } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);
const LOCALES = ["ar", "en"];
const PUBLIC_PAGES = ["/login", "/register", "/forbidden"];

export default auth(async function middleware(req) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";

  const cspHeader = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${isDev ? "'unsafe-eval'" : ""}`.trim(),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self'",
    "frame-src 'self' https://www.openstreetmap.org",
    "frame-ancestors 'self'",
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join("; ");

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const { pathname } = req.nextUrl;
  const segments = pathname.split("/").filter(Boolean);
  const hasLocale = LOCALES.includes(segments[0]);
  const locale = hasLocale ? segments[0] : "ar";

  if (!hasLocale && !pathname.startsWith("/api")) {
    const url = req.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    const res = NextResponse.redirect(url);
    res.headers.set("Content-Security-Policy", cspHeader);
    return res;
  }

  const pathWithoutLocale = hasLocale ? "/" + segments.slice(1).join("/") : pathname;
  const isPublicPage = PUBLIC_PAGES.some((p) => pathWithoutLocale === p || pathWithoutLocale.startsWith(p + "/")) || pathname.startsWith("/api/auth");
  const isAuthenticated = Boolean(req.auth?.user);
  const userRole = req.auth?.user?.role;
  const homePath = userRole === "PATIENT" ? `/${locale}/portal` : `/${locale}/dashboard`;

  if (
    isAuthenticated &&
    (pathWithoutLocale === "/login" || pathWithoutLocale === "/register" || pathWithoutLocale === "/")
  ) {
    const res = NextResponse.redirect(new URL(homePath, req.url));
    res.headers.set("Content-Security-Policy", cspHeader);
    return res;
  }

  if (!isAuthenticated && !isPublicPage) {
    const loginUrl = new URL(`/${locale}/login`, req.url);
    loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    const res = NextResponse.redirect(loginUrl);
    res.headers.set("Content-Security-Policy", cspHeader);
    return res;
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", cspHeader);
  response.headers.set("x-nonce", nonce);
  return response;
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
