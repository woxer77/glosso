import { NextRequest, NextResponse } from "next/server";
import { formatErrorResponse, RateLimitError, ValidationError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { resendVerificationSchema } from "@/modules/auth/schemas/auth";
import { resendVerificationEmail } from "@/modules/auth/server";

const RESEND_RATE_LIMIT_MAX_PER_EMAIL = 3;
const RESEND_RATE_LIMIT_MAX_PER_IP = 10;
const RESEND_RATE_LIMIT_WINDOW_MS = 300_000;

function extractClientIp(request: NextRequest): string | null {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  return request.headers.get("x-real-ip")?.trim() || null;
}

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

    const emailRateLimit = checkRateLimit(
      `resend-verification:email:${parsed.data.email}`,
      RESEND_RATE_LIMIT_MAX_PER_EMAIL,
      RESEND_RATE_LIMIT_WINDOW_MS
    );
    if (!emailRateLimit.allowed) {
      throw new RateLimitError(
        "Too many verification email requests. Please retry later.",
        emailRateLimit.retryAfterSeconds
      );
    }

    const clientIp = extractClientIp(request);
    if (clientIp) {
      const ipRateLimit = checkRateLimit(
        `resend-verification:ip:${clientIp}`,
        RESEND_RATE_LIMIT_MAX_PER_IP,
        RESEND_RATE_LIMIT_WINDOW_MS
      );
      if (!ipRateLimit.allowed) {
        throw new RateLimitError(
          "Too many verification email requests. Please retry later.",
          ipRateLimit.retryAfterSeconds
        );
      }
    }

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
