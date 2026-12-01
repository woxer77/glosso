import { NextRequest, NextResponse } from "next/server";
import { formatErrorResponse, RateLimitError, ValidationError } from "@/lib/errors";
import { enforceEmailAndIpRateLimit } from "@/lib/rate-limit";
import { resendVerificationSchema } from "@/modules/auth/schemas/auth";
import { resendVerificationEmail } from "@/modules/auth/server";

const RESEND_RATE_LIMIT_MAX_PER_EMAIL = 3;
const RESEND_RATE_LIMIT_MAX_PER_IP = 10;
const RESEND_RATE_LIMIT_WINDOW_MS = 300_000;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = resendVerificationSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.errors.map((e) => e.message).join(", "),
        parsed.error.flatten()
      );
    }

    enforceEmailAndIpRateLimit({
      namespace: "resend-verification",
      email: parsed.data.email,
      request,
      maxPerEmail: RESEND_RATE_LIMIT_MAX_PER_EMAIL,
      maxPerIp: RESEND_RATE_LIMIT_MAX_PER_IP,
      windowMs: RESEND_RATE_LIMIT_WINDOW_MS,
      errorMessage: "Too many verification email requests. Please retry later.",
    });

    await resendVerificationEmail(parsed.data.email);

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
