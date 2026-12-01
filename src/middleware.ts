import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose/jwt/verify";
import { SESSION_COOKIE_NAME } from "@/modules/auth/constants/constants";

const PROTECTED_PREFIXES = ["/dashboard", "/workspace"] as const;
const AUTH_PREFIX = "/auth";

type MiddlewareAuthState = "authenticated" | "unverified" | "unauthenticated";

function isMatchingRoute(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

async function resolveAuthState(token: string): Promise<MiddlewareAuthState> {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return "unauthenticated";
  }

  try {
    const key = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, key);
    if (typeof payload.userId !== "string" || typeof payload.email !== "string") {
      return "unauthenticated";
    }
    return payload.emailVerified === true ? "authenticated" : "unverified";
  } catch {
    // Invalidation handles expired signatures or malformed tokens
    return "unauthenticated";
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
  const authState: MiddlewareAuthState = sessionToken
    ? await resolveAuthState(sessionToken)
    : "unauthenticated";

  if (isRootRoute) {
    if (authState === "authenticated") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    const target =
      authState === "unverified" ? "/auth?state=verify-pending" : "/auth";
    const response = NextResponse.redirect(new URL(target, request.url));
    if (sessionToken && authState === "unauthenticated") {
      // Stale or invalid cookies are evicted to prevent redirect looping
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  if (isProtectedRoute && authState !== "authenticated") {
    const target =
      authState === "unverified" ? "/auth?state=verify-pending" : "/auth";
    const redirectUrl = new URL(target, request.url);
    const response = NextResponse.redirect(redirectUrl);

    if (sessionToken && authState === "unauthenticated") {
      // Stale or invalid cookies are evicted to prevent redirect looping
      response.cookies.delete(SESSION_COOKIE_NAME);
    }

    return response;
  }

  if (isAuthRoute && authState === "authenticated") {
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
