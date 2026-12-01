import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AudioPayloadTooLargeError,
  formatErrorResponse,
  RateLimitError,
  UnauthorizedError,
  UnsupportedAudioTypeError,
  ValidationError,
} from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  deleteAudioFromUploadThing,
  uploadAudioToUploadThing,
} from "@/lib/uploadthing";
import { requireSessionFromRequest } from "@/modules/auth/server";
import {
  PERSONAL_API_KEY_PREFIX,
  resolveUserIdByPersonalApiKey,
} from "@/modules/settings/server";
import {
  getVocabulary,
  addVocabularyItem,
  UPLOADTHING_MAX_AUDIO_BYTES,
} from "@/modules/vocabulary/server";

const VOCABULARY_TEXT_MAX_LENGTH = 200;
const VOCABULARY_TRANSLATION_MAX_LENGTH = 500;
const VOCABULARY_IPA_MAX_LENGTH = 200;
const VOCABULARY_CEFR_MAX_LENGTH = 10;
const VOCABULARY_CONTEXT_MAX_LENGTH = 1000;
const VOCABULARY_CUSTOM_KEY_MAX_LENGTH = 256;
const VOCABULARY_AUDIO_URL_MAX_LENGTH = 2048;
const VOCABULARY_BATCH_ID_MAX_LENGTH = 128;
const API_KEY_RATE_LIMIT_MAX_REQUESTS = 30;
const API_KEY_RATE_LIMIT_WINDOW_MS = 60_000;

const MULTIPART_FORM_FIELDS = [
  "text",
  "type",
  "contextSentence",
  "translation",
  "ipa",
  "cefr",
  "mastery",
  "batchId",
  "audioUrl",
  "customApiKey",
] as const;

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
  audioUrl: z
    .string()
    .trim()
    .url("Invalid audio URL")
    .max(
      VOCABULARY_AUDIO_URL_MAX_LENGTH,
      `Audio URL must be ${VOCABULARY_AUDIO_URL_MAX_LENGTH} characters or fewer`
    )
    .optional(),
  batchId: z
    .string()
    .trim()
    .min(1)
    .max(
      VOCABULARY_BATCH_ID_MAX_LENGTH,
      `Batch ID must be ${VOCABULARY_BATCH_ID_MAX_LENGTH} characters or fewer`
    )
    .nullable()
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

function isAllowedAudioMimeType(rawMimeType: string): boolean {
  const baseMime = rawMimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  return baseMime.startsWith("audio/") || baseMime === "video/webm";
}

function validateAudioFile(file: File): void {
  if (file.size <= 0) {
    throw new ValidationError("Audio file cannot be empty");
  }
  if (file.size > UPLOADTHING_MAX_AUDIO_BYTES) {
    throw new AudioPayloadTooLargeError();
  }
  if (!isAllowedAudioMimeType(file.type)) {
    throw new UnsupportedAudioTypeError(
      `Unsupported audio MIME type: ${file.type || "unknown"}`
    );
  }
}

async function parseMultipartVocabularyRequest(
  request: NextRequest
): Promise<{ rawBody: Record<string, unknown>; audioFile: File | null }> {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    throw new ValidationError("Invalid multipart/form-data payload");
  }

  let rawBody: Record<string, unknown> = {};
  const payloadEntry = formData.get("payload");
  if (typeof payloadEntry === "string" && payloadEntry.trim()) {
    let parsedPayload: unknown;
    try {
      parsedPayload = JSON.parse(payloadEntry);
    } catch {
      throw new ValidationError("Invalid JSON in multipart payload field");
    }
    if (
      typeof parsedPayload !== "object" ||
      parsedPayload === null ||
      Array.isArray(parsedPayload)
    ) {
      throw new ValidationError("Multipart payload must be a JSON object");
    }
    rawBody = { ...(parsedPayload as Record<string, unknown>) };
  }

  for (const field of MULTIPART_FORM_FIELDS) {
    if (rawBody[field] !== undefined) continue;
    const value = formData.get(field);
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        rawBody[field] = trimmed;
      }
    }
  }

  const audioEntry = formData.get("audio");
  let audioFile: File | null = null;
  if (audioEntry !== null) {
    if (!(audioEntry instanceof File)) {
      throw new UnsupportedAudioTypeError("Field 'audio' must be a valid file");
    }
    if (audioEntry.size > 0 || audioEntry.name) {
      validateAudioFile(audioEntry);
      audioFile = audioEntry;
    }
  }

  return { rawBody, audioFile };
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

    const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
    let rawBody: unknown;
    let audioFile: File | null = null;

    if (contentType.startsWith("multipart/form-data")) {
      const multipart = await parseMultipartVocabularyRequest(request);
      rawBody = multipart.rawBody;
      audioFile = multipart.audioFile;
    } else {
      rawBody = await request.json().catch(() => ({}));
    }

    const parsed = addVocabularySchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError("Invalid vocabulary payload", parsed.error.flatten());
    }

    let uploadedAudioKey: string | undefined;
    let uploadedAudioUrl: string | undefined;
    if (audioFile) {
      const uploaded = await uploadAudioToUploadThing(audioFile);
      uploadedAudioUrl = uploaded.ufsUrl;
      uploadedAudioKey = uploaded.key;
    }

    let item;
    try {
      item = await addVocabularyItem(userId, {
        ...parsed.data,
        ...(uploadedAudioUrl ? { audioUrl: uploadedAudioUrl } : {}),
        ...(uploadedAudioKey ? { audioKey: uploadedAudioKey } : {}),
      });
    } catch (err) {
      if (uploadedAudioKey) {
        // Avoid orphaned files in UploadThing if persistence fails (e.g. duplicate item 409)
        await deleteAudioFromUploadThing(uploadedAudioKey).catch(() => {});
      }
      throw err;
    }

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
