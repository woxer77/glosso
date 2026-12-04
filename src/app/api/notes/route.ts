import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import { createNote, getNotes } from "@/modules/notes/server";
import {
  NOTE_CONTENT_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
} from "@/modules/notes/types/notes";

const createNoteSchema = z
  .object({
    title: z
      .string()
      .max(
        NOTE_TITLE_MAX_LENGTH,
        `Title must be ${NOTE_TITLE_MAX_LENGTH} characters or fewer`
      )
      .optional()
      .default(""),
    content: z
      .string()
      .max(
        NOTE_CONTENT_MAX_LENGTH,
        `Content must be ${NOTE_CONTENT_MAX_LENGTH} characters or fewer`
      )
      .optional()
      .default(""),
    isPinned: z.boolean().optional().default(false),
  })
  .refine((data) => data.title.trim().length > 0 || data.content.trim().length > 0, {
    message: "Note title or content is required",
  });

export async function GET(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    const search = request.nextUrl.searchParams.get("search") || undefined;
    const notes = await getNotes(session.userId, { search });

    return NextResponse.json({ notes }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    const rawBody = await request.json().catch(() => ({}));

    const parsed = createNoteSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError("Invalid note payload", parsed.error.flatten());
    }

    const note = await createNote(session.userId, parsed.data);
    return NextResponse.json({ ...note, note }, { status: 201 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
