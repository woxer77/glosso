import { NextRequest, NextResponse } from "next/server";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { forgotPasswordSchema } from "@/modules/auth/schemas/auth";
import { requestPasswordReset } from "@/modules/auth/server";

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

    await requestPasswordReset(parsed.data.email);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
