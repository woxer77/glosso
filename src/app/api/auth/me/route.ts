import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { formatErrorResponse, UnauthorizedError } from "@/lib/errors";
import { getCurrentUser, SESSION_COOKIE_NAME } from "@/modules/auth/server";

async function readSessionCookie(request?: NextRequest): Promise<string | undefined> {
  const requestCookie = request?.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (requestCookie) {
    return requestCookie;
  }

  try {
    const cookieStore = await cookies();
    return cookieStore.get(SESSION_COOKIE_NAME)?.value;
  } catch {
    return undefined;
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = await readSessionCookie(request);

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
