import { prisma } from "@/lib/prisma";
import { ConflictError, UnauthorizedError, ValidationError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "../lib/password";
import { createSessionToken, verifySessionToken } from "../lib/jwt";
import { authInputSchema } from "../schemas/auth";
import type { AuthInput, AuthResponseUser } from "../types/auth";

export async function signUp(input: AuthInput): Promise<{ user: AuthResponseUser; token: string }> {
  const parseResult = authInputSchema.safeParse(input);
  if (!parseResult.success) {
    throw new ValidationError(
      parseResult.error.errors.map((e) => e.message).join(", "),
      parseResult.error.flatten()
    );
  }

  const { email, password } = parseResult.data;

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("User with this email already exists");
  }

  const passwordHash = await hashPassword(password);

  try {
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
        },
        select: {
          id: true,
          email: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      await tx.userSettings.create({
        data: {
          userId: created.id,
        },
      });

      return created;
    });

    const token = await createSessionToken({ userId: user.id, email: user.email });

    return { user, token };
  } catch (error: any) {
    if (error?.code === "P2002" || error?.message?.includes("Unique constraint failed")) {
      throw new ConflictError("User with this email already exists");
    }
    throw error;
  }
}

export async function signIn(input: AuthInput): Promise<{ user: AuthResponseUser; token: string }> {
  const parseResult = authInputSchema.safeParse(input);
  if (!parseResult.success) {
    throw new ValidationError(
      parseResult.error.errors.map((e) => e.message).join(", "),
      parseResult.error.flatten()
    );
  }

  const { email, password } = parseResult.data;

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const isValidPassword = await verifyPassword(password, user.passwordHash);
  if (!isValidPassword) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const token = await createSessionToken({ userId: user.id, email: user.email });

  return {
    user: {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    token,
  };
}

export async function getCurrentUser(token: string): Promise<AuthResponseUser | null> {
  const session = await verifySessionToken(token);

  return prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}
