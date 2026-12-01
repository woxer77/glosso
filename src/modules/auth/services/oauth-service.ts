import crypto from "crypto";
import { env } from "@/lib/env";
import {
  ExternalServiceError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createSessionToken } from "../lib/jwt";
import type { AuthResponseUser, OAuthProviderName } from "../types/auth";

export const OAUTH_STATE_COOKIE_NAME = "glosso_oauth_state";
export const OAUTH_STATE_MAX_AGE_SECONDS = 600;

export interface OAuthProfile {
  provider: OAuthProviderName;
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
}

const USER_SELECT = {
  id: true,
  email: true,
  emailVerified: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function isSupportedOAuthProvider(value: string): value is OAuthProviderName {
  return value === "google" || value === "github";
}

function getOAuthCredentials(provider: OAuthProviderName): {
  clientId: string;
  clientSecret: string;
} {
  void env.NODE_ENV;
  if (provider === "google") {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      throw new ExternalServiceError("Google OAuth", "Google OAuth credentials are not configured");
    }
    return { clientId, clientSecret };
  }

  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new ExternalServiceError("GitHub OAuth", "GitHub OAuth credentials are not configured");
  }
  return { clientId, clientSecret };
}

export function buildOAuthAuthorizeUrl(
  provider: OAuthProviderName,
  state: string,
  redirectUri: string
): string {
  const { clientId } = getOAuthCredentials(provider);

  if (provider === "google") {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "read:user user:email",
    state,
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export function verifyOAuthStateCookie(
  cookieValue: string | undefined,
  provider: OAuthProviderName,
  queryState: string | null
): boolean {
  if (!cookieValue || !queryState) {
    return false;
  }
  const expected = `${provider}:${queryState}`;
  const a = Buffer.from(cookieValue, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

async function exchangeGoogleCode(
  code: string,
  redirectUri: string,
  clientId: string,
  clientSecret: string
): Promise<OAuthProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    throw new ExternalServiceError("Google OAuth", `Token exchange failed (${tokenRes.status})`);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new ExternalServiceError("Google OAuth", "Missing access_token in response");
  }

  const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userRes.ok) {
    throw new ExternalServiceError("Google OAuth", `Userinfo fetch failed (${userRes.status})`);
  }

  const profile = (await userRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
  };

  if (!profile.sub || !profile.email) {
    throw new UnauthorizedError("Google account did not provide an email");
  }

  return {
    provider: "google",
    providerAccountId: profile.sub,
    email: profile.email.trim().toLowerCase(),
    emailVerified: profile.email_verified === true,
  };
}

async function exchangeGitHubCode(
  code: string,
  redirectUri: string,
  clientId: string,
  clientSecret: string
): Promise<OAuthProfile> {
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenRes.ok) {
    throw new ExternalServiceError("GitHub OAuth", `Token exchange failed (${tokenRes.status})`);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string; error?: string };
  if (!tokenData.access_token) {
    throw new ExternalServiceError(
      "GitHub OAuth",
      tokenData.error || "Missing access_token in response"
    );
  }

  const headers = {
    Authorization: `Bearer ${tokenData.access_token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "Glosso-App",
  };

  const [userRes, emailsRes] = await Promise.all([
    fetch("https://api.github.com/user", { headers }),
    fetch("https://api.github.com/user/emails", { headers }),
  ]);

  if (!userRes.ok) {
    throw new ExternalServiceError("GitHub OAuth", `User profile fetch failed (${userRes.status})`);
  }

  const userJson = (await userRes.json()) as { id?: number | string; email?: string | null };
  if (userJson.id === undefined || userJson.id === null) {
    throw new UnauthorizedError("GitHub account did not return a user id");
  }

  let email: string | null = null;
  let emailVerified = false;

  if (emailsRes.ok) {
    const emails = (await emailsRes.json()) as Array<{
      email: string;
      primary: boolean;
      verified: boolean;
    }>;
    const primaryVerified = emails.find((item) => item.primary && item.verified);
    const anyVerified = emails.find((item) => item.verified);
    const chosen = primaryVerified ?? anyVerified;
    if (chosen) {
      email = chosen.email.trim().toLowerCase();
      emailVerified = chosen.verified;
    }
  } else if (userJson.email) {
    email = userJson.email.trim().toLowerCase();
    emailVerified = false;
  }

  if (!email) {
    throw new UnauthorizedError("GitHub account did not return a verified email");
  }

  return {
    provider: "github",
    providerAccountId: String(userJson.id),
    email,
    emailVerified,
  };
}

export async function exchangeOAuthCodeForProfile(
  provider: OAuthProviderName,
  code: string,
  redirectUri: string
): Promise<OAuthProfile> {
  if (!code.trim()) {
    throw new ValidationError("Authorization code is required");
  }

  const { clientId, clientSecret } = getOAuthCredentials(provider);
  if (provider === "google") {
    return exchangeGoogleCode(code, redirectUri, clientId, clientSecret);
  }
  return exchangeGitHubCode(code, redirectUri, clientId, clientSecret);
}

export async function signInWithOAuthProfile(
  profile: OAuthProfile
): Promise<{ user: AuthResponseUser; token: string }> {
  const normalizedEmail = profile.email.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new ValidationError("OAuth profile email is required");
  }
  if (!profile.emailVerified) {
    throw new ForbiddenError(
      "OAuth provider email address is not verified",
      "EMAIL_NOT_VERIFIED"
    );
  }

  const user = await prisma.$transaction(async (tx) => {
    const existingOAuth = await tx.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      },
      include: { user: { select: USER_SELECT } },
    });

    if (existingOAuth) {
      if (existingOAuth.email !== normalizedEmail) {
        await tx.oAuthAccount.update({
          where: { id: existingOAuth.id },
          data: { email: normalizedEmail },
        });
      }

      if (!existingOAuth.user.emailVerified) {
        return tx.user.update({
          where: { id: existingOAuth.userId },
          data: { emailVerified: true },
          select: USER_SELECT,
        });
      }

      return existingOAuth.user;
    }

    const existingUser = await tx.user.findUnique({
      where: { email: normalizedEmail },
      select: USER_SELECT,
    });

    if (existingUser) {
      await tx.oAuthAccount.create({
        data: {
          userId: existingUser.id,
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
          email: normalizedEmail,
        },
      });

      if (!existingUser.emailVerified) {
        return tx.user.update({
          where: { id: existingUser.id },
          data: { emailVerified: true },
          select: USER_SELECT,
        });
      }

      return existingUser;
    }

    const createdUser = await tx.user.create({
      data: {
        email: normalizedEmail,
        passwordHash: null,
        emailVerified: true,
      },
      select: USER_SELECT,
    });

    await tx.userSettings.create({
      data: { userId: createdUser.id },
    });

    await tx.oAuthAccount.create({
      data: {
        userId: createdUser.id,
        provider: profile.provider,
        providerAccountId: profile.providerAccountId,
        email: normalizedEmail,
      },
    });

    return createdUser;
  });

  const token = await createSessionToken({
    userId: user.id,
    email: user.email,
    emailVerified: true,
  });

  return { user, token };
}
