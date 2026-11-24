import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose/jwt/verify";
import { SESSION_COOKIE_NAME } from "@/modules/auth/constants/constants";

const PROTECTED_PREFIXES = ["/dashboard", "/workspace"] as const;
const AUTH_PREFIX = "/auth";

function isMatchingRoute(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

async function verifyToken(token: string): Promise<boolean> {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return false;
  }

  try {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, key);
    return typeof payload.userId === "string" && typeof payload.email === "string";
  } catch {
    // Invalidation handles expired signatures or malformed tokens
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) =>
    isMatchingRoute(pathname, prefix)
  );
  const isAuthRoute = isMatchingRoute(pathname, AUTH_PREFIX);
  const isRootRoute = pathname === "/";

  if (!isProtectedRoute && !isAuthRoute && !isRootRoute) {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = sessionToken ? await verifyToken(sessionToken) : false;

  if (isRootRoute) {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    const response = NextResponse.redirect(new URL("/auth", request.url));
    if (sessionToken) {
      // Stale or invalid cookies are evicted to prevent redirect looping
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  if (isProtectedRoute && !isAuthenticated) {
    const redirectUrl = new URL("/auth", request.url);
    const response = NextResponse.redirect(redirectUrl);

    if (sessionToken) {
      // Stale or invalid cookies are evicted to prevent redirect looping
      response.cookies.delete(SESSION_COOKIE_NAME);
    }

    return response;
  }

  if (isAuthRoute && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/dashboard",
    "/dashboard/:path*",
    "/workspace",
    "/workspace/:path*",
    "/auth",
    "/auth/:path*",
  ],
};
