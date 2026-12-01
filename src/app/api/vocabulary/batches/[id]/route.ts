import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import {
  deleteVocabularyBatch,
  updateVocabularyBatch,
} from "@/modules/vocabulary/server";

const BATCH_TITLE_MAX_LENGTH = 120;

const updateBatchSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Batch title cannot be empty")
      .max(
        BATCH_TITLE_MAX_LENGTH,
        `Batch title must be ${BATCH_TITLE_MAX_LENGTH} characters or fewer`
      )
      .optional(),
    mastery: z.enum(["weak", "medium", "strong"]).optional(),
  })
  .refine((data) => data.title !== undefined || data.mastery !== undefined, {
    message: "At least one field (title or mastery) must be provided",
  });

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSessionFromRequest(request);
    const { id } = await context.params;
    const rawBody = await request.json().catch(() => ({}));

    const parsed = updateBatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError("Invalid batch update payload", parsed.error.flatten());
    }

    const batch = await updateVocabularyBatch(session.userId, id, parsed.data);

    return NextResponse.json({ ...batch, batch }, { status: 200 });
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
    const session = await requireSessionFromRequest(request);
    const { id } = await context.params;

    await deleteVocabularyBatch(session.userId, id);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
