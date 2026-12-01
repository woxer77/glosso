import { env } from "@/lib/env";
import {
  ConflictError,
  EmailNotVerifiedError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import {
  EMAIL_VERIFICATION_TTL_MINUTES,
  PASSWORD_RESET_TTL_MINUTES,
} from "../constants/constants";
import { sendPasswordResetEmail, sendVerificationEmail } from "../lib/email-mailer";
import { consumeEmailToken, issueEmailToken } from "../lib/email-tokens";
import { createSessionToken, verifySessionToken } from "../lib/jwt";
import { hashPassword, verifyPassword } from "../lib/password";
import { authInputSchema, forgotPasswordSchema } from "../schemas/auth";
import type { AuthInput, AuthResponseUser } from "../types/auth";

const USER_SELECT = {
  id: true,
  email: true,
  emailVerified: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface EmailSendOverrides {
  sendVerification?: (to: string, verifyUrl: string) => Promise<void>;
  sendReset?: (to: string, resetUrl: string) => Promise<void>;
}

function getAppBaseUrl(): string {
  return env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
}

function buildVerifyEmailUrl(rawToken: string): string {
  return `${getAppBaseUrl()}/api/auth/verify-email?token=${encodeURIComponent(rawToken)}`;
}

function buildResetPasswordUrl(rawToken: string): string {
  return `${getAppBaseUrl()}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
}

export async function signUp(
  input: AuthInput,
  options?: Pick<EmailSendOverrides, "sendVerification">
): Promise<{ user: AuthResponseUser; verificationRequired: true }> {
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

  let user: AuthResponseUser;
  try {
    user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          emailVerified: false,
        },
        select: USER_SELECT,
      });

      await tx.userSettings.create({
        data: {
          userId: created.id,
        },
      });

      return created;
    });
  } catch (error: unknown) {
    const prismaError = error as { code?: string; message?: string };
    if (
      prismaError?.code === "P2002" ||
      prismaError?.message?.includes("Unique constraint failed")
    ) {
      throw new ConflictError("User with this email already exists");
    }
    throw error;
  }

  try {
    const rawToken = await issueEmailToken(
      user.id,
      "verify_email",
      EMAIL_VERIFICATION_TTL_MINUTES
    );
    const verifyUrl = buildVerifyEmailUrl(rawToken);
    const deliver = options?.sendVerification ?? sendVerificationEmail;
    await deliver(user.email, verifyUrl);
  } catch (error) {
    // Roll back unverified account if initial email delivery fails so the user can retry sign-up
    await prisma.user.delete({ where: { id: user.id } }).catch(() => undefined);
    throw error;
  }

  return { user, verificationRequired: true };
}

export async function signIn(
  input: AuthInput
): Promise<{ user: AuthResponseUser; token: string }> {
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
      ...USER_SELECT,
      passwordHash: true,
    },
  });

  if (!user || !user.passwordHash) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const isValidPassword = await verifyPassword(password, user.passwordHash);
  if (!isValidPassword) {
    throw new UnauthorizedError("Invalid email or password");
  }

  if (!user.emailVerified) {
    throw new EmailNotVerifiedError();
  }

  const token = await createSessionToken({
    userId: user.id,
    email: user.email,
    emailVerified: true,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    token,
  };
}

export async function verifyEmailToken(
  rawToken: string
): Promise<{ user: AuthResponseUser; token: string }> {
  const { userId } = await consumeEmailToken(rawToken, "verify_email");

  const user = await prisma.user.update({
    where: { id: userId },
    data: { emailVerified: true },
    select: USER_SELECT,
  });

  const token = await createSessionToken({
    userId: user.id,
    email: user.email,
    emailVerified: true,
  });

  return { user, token };
}

export async function resendVerificationEmail(
  email: string,
  options?: Pick<EmailSendOverrides, "sendVerification">
): Promise<void> {
  const parseResult = forgotPasswordSchema.safeParse({ email });
  if (!parseResult.success) {
    throw new ValidationError(
      parseResult.error.errors.map((e) => e.message).join(", "),
      parseResult.error.flatten()
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: parseResult.data.email },
    select: { id: true, email: true, emailVerified: true },
  });

  if (!user || user.emailVerified) {
    return;
  }

  const rawToken = await issueEmailToken(
    user.id,
    "verify_email",
    EMAIL_VERIFICATION_TTL_MINUTES
  );
  const verifyUrl = buildVerifyEmailUrl(rawToken);
  const deliver = options?.sendVerification ?? sendVerificationEmail;
  await deliver(user.email, verifyUrl);
}

export async function requestPasswordReset(
  email: string,
  options?: Pick<EmailSendOverrides, "sendReset">
): Promise<void> {
  const parseResult = forgotPasswordSchema.safeParse({ email });
  if (!parseResult.success) {
    throw new ValidationError(
      parseResult.error.errors.map((e) => e.message).join(", "),
      parseResult.error.flatten()
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: parseResult.data.email },
    select: { id: true, email: true },
  });

  if (!user) {
    return;
  }

  const rawToken = await issueEmailToken(
    user.id,
    "reset_password",
    PASSWORD_RESET_TTL_MINUTES
  );
  const resetUrl = buildResetPasswordUrl(rawToken);
  const deliver = options?.sendReset ?? sendPasswordResetEmail;
  await deliver(user.email, resetUrl);
}

export async function resetPasswordWithToken(
  rawToken: string,
  newPassword: string
): Promise<void> {
  const passwordResult = authInputSchema.shape.password.safeParse(newPassword);
  if (!passwordResult.success) {
    throw new ValidationError(
      passwordResult.error.errors.map((e) => e.message).join(", "),
      passwordResult.error.flatten()
    );
  }

  const { userId } = await consumeEmailToken(rawToken, "reset_password");
  const passwordHash = await hashPassword(passwordResult.data);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
}

export async function getCurrentUser(token: string): Promise<AuthResponseUser | null> {
  const session = await verifySessionToken(token);

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: USER_SELECT,
  });

  if (user && !user.emailVerified) {
    throw new EmailNotVerifiedError();
  }

  return user;
}
