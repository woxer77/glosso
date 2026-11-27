import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  formatErrorResponse,
  RateLimitError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireSessionFromRequest } from "@/modules/auth/server";
import {
  PERSONAL_API_KEY_PREFIX,
  resolveUserIdByPersonalApiKey,
} from "@/modules/settings/server";
import { getVocabulary, addVocabularyItem } from "@/modules/vocabulary/server";

const VOCABULARY_TEXT_MAX_LENGTH = 200;
const VOCABULARY_TRANSLATION_MAX_LENGTH = 500;
const VOCABULARY_IPA_MAX_LENGTH = 200;
const VOCABULARY_CEFR_MAX_LENGTH = 10;
const VOCABULARY_CONTEXT_MAX_LENGTH = 1000;
const VOCABULARY_CUSTOM_KEY_MAX_LENGTH = 256;
const API_KEY_RATE_LIMIT_MAX_REQUESTS = 30;
const API_KEY_RATE_LIMIT_WINDOW_MS = 60_000;

const addVocabularySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Text is required")
    .max(
      VOCABULARY_TEXT_MAX_LENGTH,
      `Text must be ${VOCABULARY_TEXT_MAX_LENGTH} characters or fewer`
    ),
  type: z.enum(["word", "expression"]),
  translation: z
    .string()
    .trim()
    .max(
      VOCABULARY_TRANSLATION_MAX_LENGTH,
      `Translation must be ${VOCABULARY_TRANSLATION_MAX_LENGTH} characters or fewer`
    )
    .optional(),
  ipa: z
    .string()
    .trim()
    .max(
      VOCABULARY_IPA_MAX_LENGTH,
      `IPA must be ${VOCABULARY_IPA_MAX_LENGTH} characters or fewer`
    )
    .optional(),
  cefr: z
    .string()
    .trim()
    .max(
      VOCABULARY_CEFR_MAX_LENGTH,
      `CEFR must be ${VOCABULARY_CEFR_MAX_LENGTH} characters or fewer`
    )
    .optional(),
  mastery: z.enum(["weak", "medium", "strong"]).optional(),
  contextSentence: z
    .string()
    .trim()
    .max(
      VOCABULARY_CONTEXT_MAX_LENGTH,
      `Context sentence must be ${VOCABULARY_CONTEXT_MAX_LENGTH} characters or fewer`
    )
    .optional(),
  customApiKey: z
    .string()
    .trim()
    .max(
      VOCABULARY_CUSTOM_KEY_MAX_LENGTH,
      `Custom API key must be ${VOCABULARY_CUSTOM_KEY_MAX_LENGTH} characters or fewer`
    )
    .optional(),
});

const getVocabularyQuerySchema = z.object({
  type: z.enum(["word", "expression"]).optional(),
  mastery: z.enum(["weak", "medium", "strong"]).optional(),
  search: z.string().trim().optional(),
});

async function resolveVocabularyPostAuth(
  request: NextRequest
): Promise<{ userId: string; isApiKey: boolean }> {
  const xApiKey = request.headers.get("x-api-key")?.trim();
  if (xApiKey) {
    const userId = await resolveUserIdByPersonalApiKey(xApiKey);
    if (!userId) {
      throw new UnauthorizedError("Invalid API key");
    }
    return { userId, isApiKey: true };
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken.startsWith(PERSONAL_API_KEY_PREFIX)) {
      const userId = await resolveUserIdByPersonalApiKey(bearerToken);
      if (!userId) {
        throw new UnauthorizedError("Invalid API key");
      }
      return { userId, isApiKey: true };
    }
  }

  const session = await requireSessionFromRequest(request);
  return { userId: session.userId, isApiKey: false };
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
    const { userId, isApiKey } = await resolveVocabularyPostAuth(request);

    if (isApiKey) {
      const rateLimit = checkRateLimit(
        `vocab-api:${userId}`,
        API_KEY_RATE_LIMIT_MAX_REQUESTS,
        API_KEY_RATE_LIMIT_WINDOW_MS
      );
      if (!rateLimit.allowed) {
        throw new RateLimitError(
          "Too many vocabulary API requests. Please retry later.",
          rateLimit.retryAfterSeconds
        );
      }
    }

    const body = await request.json().catch(() => ({}));

    const parsed = addVocabularySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid vocabulary payload", parsed.error.flatten());
    }

    const item = await addVocabularyItem(userId, parsed.data);

    return NextResponse.json({ ...item, item }, { status: 201 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    const headers =
      error instanceof RateLimitError
        ? { "Retry-After": String(error.retryAfterSeconds) }
        : undefined;
    return NextResponse.json(body, { status, headers });
  }
}
