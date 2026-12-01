import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import { assignItemToBatch } from "@/modules/vocabulary/server";

const BATCH_ID_MAX_LENGTH = 128;

const assignBatchSchema = z.object({
  batchId: z
    .string()
    .trim()
    .min(1, "Batch ID cannot be empty")
    .max(
      BATCH_ID_MAX_LENGTH,
      `Batch ID must be ${BATCH_ID_MAX_LENGTH} characters or fewer`
    )
    .nullable(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSessionFromRequest(request);
    const { id } = await context.params;
    const rawBody = await request.json().catch(() => ({}));

    const parsed = assignBatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError("Invalid batch assignment payload", parsed.error.flatten());
    }

    const item = await assignItemToBatch(session.userId, id, parsed.data.batchId);

    return NextResponse.json({ ...item, item }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
