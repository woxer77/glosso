import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { formatErrorResponse, UnauthorizedError, ValidationError } from "@/lib/errors";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";
import { saveSentence, getLessonSentences, deleteSentence } from "@/modules/workspace/server";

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
    const body = await request.json().catch(() => ({}));
    const { text, timecode } = body;

    const sentence = await saveSentence(
      session.userId,
      lessonId,
      text,
      timecode ?? 0
    );

    return NextResponse.json({ ...sentence, sentence }, { status: 201 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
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
    const { id: lessonId } = await context.params;

    const sentences = await getLessonSentences(session.userId, lessonId);

    return NextResponse.json({ sentences }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
    const sentenceId =
      request.nextUrl.searchParams.get("sentenceId") ||
      (await request.json().catch(() => ({}))).sentenceId;

    if (!sentenceId) {
      throw new ValidationError("sentenceId is required");
    }

    await deleteSentence(session.userId, sentenceId);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
