import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { InvalidOrExpiredTokenError } from "@/lib/errors";
import type { EmailTokenType } from "../types/auth";

const RAW_TOKEN_BYTES = 32;

export function hashEmailToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function issueEmailToken(
  userId: string,
  type: EmailTokenType,
  ttlMinutes: number
): Promise<string> {
  const rawToken = crypto.randomBytes(RAW_TOKEN_BYTES).toString("hex");
  const tokenHash = hashEmailToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMinutes * 60_000);

  await prisma.$transaction(async (tx) => {
    await tx.emailToken.updateMany({
      where: { userId, type, usedAt: null },
      data: { usedAt: now },
    });

    await tx.emailToken.create({
      data: {
        userId,
        type,
        tokenHash,
        expiresAt,
      },
    });
  });

  return rawToken;
}

export async function consumeEmailToken(
  rawToken: string,
  expectedType: EmailTokenType
): Promise<{ id: string; userId: string }> {
  const trimmed = rawToken.trim();
  if (!trimmed || trimmed.length < 32) {
    throw new InvalidOrExpiredTokenError("Invalid token", 400, "INVALID_TOKEN");
  }

  const tokenHash = hashEmailToken(trimmed);
  const record = await prisma.emailToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      type: true,
      expiresAt: true,
      usedAt: true,
    },
  });

  if (!record || record.type !== expectedType) {
    throw new InvalidOrExpiredTokenError("Invalid token", 400, "INVALID_TOKEN");
  }

  const now = new Date();
  if (record.usedAt !== null || record.expiresAt <= now) {
    throw new InvalidOrExpiredTokenError(
      "Token has expired or has already been used",
      410,
      "TOKEN_EXPIRED"
    );
  }

  // Conditional update prevents concurrent double-redemption of a single token
  const consumed = await prisma.emailToken.updateMany({
    where: { id: record.id, usedAt: null },
    data: { usedAt: now },
  });

  if (consumed.count === 0) {
    throw new InvalidOrExpiredTokenError(
      "Token has already been used",
      410,
      "TOKEN_EXPIRED"
    );
  }

  return { id: record.id, userId: record.userId };
}
