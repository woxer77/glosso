import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { UnauthorizedError } from "@/lib/errors";
import { SESSION_COOKIE_NAME } from "../constants/constants";
import type { UserSession } from "../types/auth";
import { verifySessionToken } from "./jwt";

/**
 * Reads and verifies the current session email from HTTP-only cookies in Server Components.
 */
export async function getSessionUserEmail(): Promise<string> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return "";
    }
    const session = await verifySessionToken(token);
    return session.email;
  } catch {
    return "";
  }
}

export async function extractSessionToken(request: NextRequest): Promise<string | null> {
  const cookieValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieValue) {
    return cookieValue;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      return token;
    }
  } catch {
    // cookies() may throw outside Next.js request lifecycle
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim() || null;
  }

  return null;
}

export async function requireSessionFromRequest(request: NextRequest): Promise<UserSession> {
  const token = await extractSessionToken(request);
  if (!token) {
    throw new UnauthorizedError("Authentication required");
  }
  return verifySessionToken(token);
}
