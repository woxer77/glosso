import { NextRequest, NextResponse } from "next/server";
import { formatErrorResponse, RateLimitError, ValidationError } from "@/lib/errors";
import { enforceEmailAndIpRateLimit } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/modules/auth/schemas/auth";
import { requestPasswordReset } from "@/modules/auth/server";

const FORGOT_PASSWORD_RATE_LIMIT_MAX_PER_EMAIL = 3;
const FORGOT_PASSWORD_RATE_LIMIT_MAX_PER_IP = 10;
const FORGOT_PASSWORD_RATE_LIMIT_WINDOW_MS = 300_000;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.errors.map((e) => e.message).join(", "),
        parsed.error.flatten()
      );
    }

    enforceEmailAndIpRateLimit({
      namespace: "forgot-password",
      email: parsed.data.email,
      request,
      maxPerEmail: FORGOT_PASSWORD_RATE_LIMIT_MAX_PER_EMAIL,
      maxPerIp: FORGOT_PASSWORD_RATE_LIMIT_MAX_PER_IP,
      windowMs: FORGOT_PASSWORD_RATE_LIMIT_WINDOW_MS,
      errorMessage: "Too many password reset requests. Please retry later.",
    });

    await requestPasswordReset(parsed.data.email);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    const headers =
      error instanceof RateLimitError
        ? { "Retry-After": String(error.retryAfterSeconds) }
        : undefined;
    return NextResponse.json(body, { status, headers });
  }
}
