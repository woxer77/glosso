import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ExternalServiceError, NotFoundError, formatErrorResponse } from "@/lib/errors";
import {
  buildOAuthAuthorizeUrl,
  isSupportedOAuthProvider,
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_MAX_AGE_SECONDS,
} from "@/modules/auth/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await context.params;
    if (!isSupportedOAuthProvider(provider)) {
      throw new NotFoundError("OAuth provider");
    }

    const state = crypto.randomBytes(24).toString("hex");
    const origin = request.nextUrl.origin;
    const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;
    const authorizeUrl = buildOAuthAuthorizeUrl(provider, state, redirectUri);

    const response = NextResponse.redirect(authorizeUrl);
    response.cookies.set(OAUTH_STATE_COOKIE_NAME, `${provider}:${state}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
    });
    return response;
  } catch (error) {
    if (error instanceof ExternalServiceError) {
      const acceptsHtml = request.headers.get("accept")?.includes("text/html") ?? false;
      if (acceptsHtml) {
        return NextResponse.redirect(
          new URL("/auth?oauthError=provider_not_configured", request.url)
        );
      }
      return NextResponse.json(
        { error: error.message, code: "OAUTH_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
