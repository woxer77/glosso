import { NextResponse } from "next/server";
import { signIn, SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "@/modules/auth/server";
import { formatErrorResponse } from "@/lib/errors";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { user, token } = await signIn(body);

    const response = NextResponse.json({ user }, { status: 200 });
    response.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
    return response;
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
