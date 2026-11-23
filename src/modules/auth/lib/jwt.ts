import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import { UnauthorizedError } from "@/lib/errors";
import { SESSION_MAX_AGE_SECONDS } from "../constants/constants";
import type { UserSession } from "../types/auth";

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(env.JWT_SECRET);
}

export async function createSessionToken(payload: { userId: string; email: string }): Promise<string> {
  return new SignJWT({ userId: payload.userId, email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<UserSession> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());

    if (typeof payload.userId !== "string" || typeof payload.email !== "string" || typeof payload.exp !== "number") {
      throw new UnauthorizedError("Invalid token payload structure");
    }

    return {
      userId: payload.userId,
      email: payload.email,
      expiresAt: payload.exp,
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new UnauthorizedError("Invalid or expired session token");
  }
}
