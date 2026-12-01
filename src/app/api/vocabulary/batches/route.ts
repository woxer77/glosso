import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import {
  createVocabularyBatch,
  getVocabularyBatches,
} from "@/modules/vocabulary/server";

const BATCH_TITLE_MAX_LENGTH = 120;

const getBatchesQuerySchema = z.object({
  type: z.enum(["word", "expression"]).optional(),
});

const createBatchSchema = z.object({
  type: z.enum(["word", "expression"]),
  mastery: z.enum(["weak", "medium", "strong"]).optional(),
  title: z
    .string()
    .trim()
    .min(1, "Batch title is required")
    .max(
      BATCH_TITLE_MAX_LENGTH,
      `Batch title must be ${BATCH_TITLE_MAX_LENGTH} characters or fewer`
    ),
});

export async function GET(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    const rawType = request.nextUrl.searchParams.get("type") || undefined;

    const queryResult = getBatchesQuerySchema.safeParse({ type: rawType });
    if (!queryResult.success) {
      throw new ValidationError("Invalid query parameters", queryResult.error.flatten());
    }

    const batches = await getVocabularyBatches(session.userId, queryResult.data.type);

    return NextResponse.json({ batches }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    const rawBody = await request.json().catch(() => ({}));

    const parsed = createBatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError("Invalid batch payload", parsed.error.flatten());
    }

    const batch = await createVocabularyBatch(session.userId, parsed.data);

    return NextResponse.json({ ...batch, batch }, { status: 201 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
