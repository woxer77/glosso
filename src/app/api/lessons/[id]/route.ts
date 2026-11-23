import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { formatErrorResponse, UnauthorizedError } from "@/lib/errors";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";
import { getWorkspaceLesson } from "@/modules/workspace/server";

async function extractSessionToken(request: NextRequest): Promise<string | null> {
  const cookieValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieValue) {
    return cookieValue;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      return token;
    }
  } catch {
    // cookies() might throw if invoked outside Next.js request scope
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
    const { id } = await context.params;
    const courseId = request.nextUrl.searchParams.get("courseId") || "";

    const data = await getWorkspaceLesson(session.userId, courseId, id);

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
