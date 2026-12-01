import { NextRequest, NextResponse } from "next/server";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { resetPasswordSchema } from "@/modules/auth/schemas/auth";
import { resetPasswordWithToken } from "@/modules/auth/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        parsed.error.errors.map((e) => e.message).join(", "),
        parsed.error.flatten()
      );
    }

    await resetPasswordWithToken(parsed.data.token, parsed.data.password);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
