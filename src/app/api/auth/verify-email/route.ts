import { NextRequest, NextResponse } from "next/server";
import {
  formatErrorResponse,
  InvalidOrExpiredTokenError,
  ValidationError,
} from "@/lib/errors";
import { verifyEmailSchema } from "@/modules/auth/schemas/auth";
import {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  verifyEmailToken,
} from "@/modules/auth/server";

const VERIFY_ERROR_REDIRECT_PATH = "/auth?verifyError=invalid_or_expired";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim() ?? "";

  if (!token) {
    return NextResponse.redirect(new URL(VERIFY_ERROR_REDIRECT_PATH, request.url));
  }

  try {
    const { token: sessionToken } = await verifyEmailToken(token);
    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, SESSION_COOKIE_OPTIONS);
    return response;
  } catch (error) {
    if (error instanceof InvalidOrExpiredTokenError || error instanceof ValidationError) {
      return NextResponse.redirect(new URL(VERIFY_ERROR_REDIRECT_PATH, request.url));
    }
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = verifyEmailSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.errors.map((e) => e.message).join(", "),
        parsed.error.flatten()
      );
    }

    const { user, token } = await verifyEmailToken(parsed.data.token);
    const response = NextResponse.json({ user }, { status: 200 });
    response.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
    return response;
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
