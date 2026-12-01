import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import { EmailNotVerifiedError, UnauthorizedError } from "@/lib/errors";
import { SESSION_MAX_AGE_SECONDS } from "../constants/constants";
import type { UserSession } from "../types/auth";

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(env.JWT_SECRET);
}

export async function createSessionToken(payload: {
  userId: string;
  email: string;
  emailVerified?: boolean;
}): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    emailVerified: payload.emailVerified ?? true,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<UserSession> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());

    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.exp !== "number"
    ) {
      throw new UnauthorizedError("Invalid token payload structure");
    }

    const emailVerified = payload.emailVerified === true;
    if (!emailVerified) {
      throw new EmailNotVerifiedError();
    }

    return {
      userId: payload.userId,
      email: payload.email,
      emailVerified,
      expiresAt: payload.exp,
    };
  } catch (error) {
    if (error instanceof UnauthorizedError || error instanceof EmailNotVerifiedError) {
      throw error;
    }
    throw new UnauthorizedError("Invalid or expired session token");
  }
}
