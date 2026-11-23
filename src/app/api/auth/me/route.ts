import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser, SESSION_COOKIE_NAME } from "@/modules/auth/server";
import { UnauthorizedError, formatErrorResponse } from "@/lib/errors";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
      throw new UnauthorizedError("Session not found");
    }

    const user = await getCurrentUser(token);
    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
