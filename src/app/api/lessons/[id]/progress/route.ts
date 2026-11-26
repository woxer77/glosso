import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { formatErrorResponse, UnauthorizedError, ValidationError } from "@/lib/errors";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";
import { updateWatchProgress } from "@/modules/workspace/server";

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

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
    const { id: lessonId } = await context.params;

    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      const rawText = await request.text().catch(() => "");
      if (rawText) {
        try {
          body = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          body = {};
        }
      }
    }

    const { courseId, timecode, isCompleted } = body as {
      courseId?: string;
      timecode?: number | string;
      isCompleted?: boolean;
    };

    if (timecode === undefined || timecode === null) {
      throw new ValidationError("Field 'timecode' is required");
    }

    await updateWatchProgress(
      session.userId,
      courseId || "",
      lessonId,
      Number(timecode),
      isCompleted !== undefined ? Boolean(isCompleted) : undefined
    );

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return POST(request, context);
}
