import { NextRequest, NextResponse } from "next/server";
import { ForbiddenError } from "@/lib/errors";
import {
  exchangeOAuthCodeForProfile,
  isSupportedOAuthProvider,
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  signInWithOAuthProfile,
  verifyOAuthStateCookie,
} from "@/modules/auth/server";

function redirectWithOAuthError(request: NextRequest, code: string): NextResponse {
  const response = NextResponse.redirect(
    new URL(`/auth?oauthError=${encodeURIComponent(code)}`, request.url)
  );
  response.cookies.delete(OAUTH_STATE_COOKIE_NAME);
  return response;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  if (!isSupportedOAuthProvider(provider)) {
    return redirectWithOAuthError(request, "unsupported_provider");
  }

  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) {
    return redirectWithOAuthError(request, "access_denied");
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookieState = request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;

  if (!verifyOAuthStateCookie(cookieState, provider, state) || !code) {
    return redirectWithOAuthError(request, "invalid_state");
  }

  try {
    const redirectUri = `${request.nextUrl.origin}/api/auth/oauth/${provider}/callback`;
    const profile = await exchangeOAuthCodeForProfile(provider, code, redirectUri);
    const { token } = await signInWithOAuthProfile(profile);

    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.delete(OAUTH_STATE_COOKIE_NAME);
    response.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
    return response;
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return redirectWithOAuthError(request, "email_not_verified");
    }
    return redirectWithOAuthError(request, "oauth_failed");
  }
}
