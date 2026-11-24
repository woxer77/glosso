import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { formatErrorResponse, UnauthorizedError, ValidationError } from "@/lib/errors";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";
import {
  getVocabularyItemById,
  updateVocabularyItem,
  deleteVocabularyItem,
} from "@/modules/vocabulary/server";

const updateVocabularySchema = z.object({
  translation: z.string().trim().optional(),
  ipa: z.string().trim().optional(),
  cefr: z.string().trim().optional(),
  mastery: z.enum(["weak", "medium", "strong"]).optional(),
});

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
    // cookies() may throw outside Next.js request lifecycle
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

    const item = await getVocabularyItemById(session.userId, id);

    return NextResponse.json({ ...item, item }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(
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
    const body = await request.json().catch(() => ({}));

    const parsed = updateVocabularySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid update payload", parsed.error.flatten());
    }

    const updated = await updateVocabularyItem(session.userId, id, parsed.data);

    return NextResponse.json({ ...updated, item: updated }, { status: 200 });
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
    const { id } = await context.params;

    await deleteVocabularyItem(session.userId, id);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
