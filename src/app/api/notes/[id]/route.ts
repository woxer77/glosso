import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import { deleteNote, updateNote } from "@/modules/notes/server";
import {
  NOTE_CONTENT_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
} from "@/modules/notes/types/notes";

const updateNoteSchema = z
  .object({
    title: z
      .string()
      .max(
        NOTE_TITLE_MAX_LENGTH,
        `Title must be ${NOTE_TITLE_MAX_LENGTH} characters or fewer`
      )
      .optional(),
    content: z
      .string()
      .max(
        NOTE_CONTENT_MAX_LENGTH,
        `Content must be ${NOTE_CONTENT_MAX_LENGTH} characters or fewer`
      )
      .optional(),
    isPinned: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.content !== undefined ||
      data.isPinned !== undefined,
    { message: "At least one field must be provided" }
  );

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSessionFromRequest(request);
    const { id } = await context.params;
    const rawBody = await request.json().catch(() => ({}));

    const parsed = updateNoteSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError("Invalid note update payload", parsed.error.flatten());
    }

    const note = await updateNote(session.userId, id, parsed.data);
    return NextResponse.json({ ...note, note }, { status: 200 });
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

    await deleteNote(session.userId, id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
