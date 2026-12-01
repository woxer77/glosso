import { NextResponse } from "next/server";
import { signUp } from "@/modules/auth/server";
import { formatErrorResponse } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { user, verificationRequired } = await signUp(body);

    return NextResponse.json({ user, verificationRequired }, { status: 201 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
