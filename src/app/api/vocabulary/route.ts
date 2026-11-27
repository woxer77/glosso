import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, UnauthorizedError, ValidationError } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import {
  PERSONAL_API_KEY_PREFIX,
  resolveUserIdByPersonalApiKey,
} from "@/modules/settings/server";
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

async function resolveVocabularyPostUserId(request: NextRequest): Promise<string> {
  const xApiKey = request.headers.get("x-api-key")?.trim();
  if (xApiKey) {
    const userId = await resolveUserIdByPersonalApiKey(xApiKey);
    if (!userId) {
      throw new UnauthorizedError("Invalid API key");
    }
    return userId;
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken.startsWith(PERSONAL_API_KEY_PREFIX)) {
      const userId = await resolveUserIdByPersonalApiKey(bearerToken);
      if (!userId) {
        throw new UnauthorizedError("Invalid API key");
      }
      return userId;
    }
  }

  const session = await requireSessionFromRequest(request);
  return session.userId;
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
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
    const userId = await resolveVocabularyPostUserId(request);
    const body = await request.json().catch(() => ({}));

    const parsed = addVocabularySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid vocabulary payload", parsed.error.flatten());
    }

    const item = await addVocabularyItem(userId, parsed.data);

    return NextResponse.json({ ...item, item }, { status: 201 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
