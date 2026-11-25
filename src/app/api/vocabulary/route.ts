import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { formatErrorResponse, UnauthorizedError, ValidationError } from "@/lib/errors";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";
import { getVocabulary, addVocabularyItem } from "@/modules/vocabulary/server";

const addVocabularySchema = z.object({
  text: z.string().trim().min(1, "Text is required"),
  type: z.enum(["word", "expression"]),
  translation: z.string().trim().optional(),
  ipa: z.string().trim().optional(),
  cefr: z.string().trim().optional(),
  mastery: z.enum(["weak", "medium", "strong"]).optional(),
  contextSentence: z.string().trim().optional(),
  customApiKey: z.string().trim().optional(),
});

const getVocabularyQuerySchema = z.object({
  type: z.enum(["word", "expression"]).optional(),
  mastery: z.enum(["weak", "medium", "strong"]).optional(),
  search: z.string().trim().optional(),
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

export async function GET(request: NextRequest) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
    const searchParams = request.nextUrl.searchParams;

    const rawQuery = {
      type: searchParams.get("type") || undefined,
      mastery: searchParams.get("mastery") || undefined,
      search: searchParams.get("search") || undefined,
    };

    const queryResult = getVocabularyQuerySchema.safeParse(rawQuery);
    if (!queryResult.success) {
      throw new ValidationError("Invalid query parameters", queryResult.error.flatten());
    }

    const items = await getVocabulary(session.userId, queryResult.data);

    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
    const body = await request.json().catch(() => ({}));

    const parsed = addVocabularySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid vocabulary payload", parsed.error.flatten());
    }

    const item = await addVocabularyItem(session.userId, parsed.data);

    return NextResponse.json({ ...item, item }, { status: 201 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
