import { prisma } from "@/lib/prisma";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import {
  NOTE_CONTENT_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
  type CreateNoteInput,
  type NotesFilter,
  type UpdateNoteInput,
  type UserNoteItem,
} from "../types/notes";

function assertValidUserId(userId: string): void {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
}

function assertValidNoteId(noteId: string): void {
  if (!noteId || typeof noteId !== "string") {
    throw new ValidationError("Note ID is required");
  }
}

function normalizeNoteFields(title: string, content: string): {
  title: string;
  content: string;
} {
  const normalizedTitle = title.trim();
  const normalizedContent = content.replace(/\r\n/g, "\n");

  if (normalizedTitle.length > NOTE_TITLE_MAX_LENGTH) {
    throw new ValidationError(
      `Title must be ${NOTE_TITLE_MAX_LENGTH} characters or fewer`
    );
  }
  if (normalizedContent.length > NOTE_CONTENT_MAX_LENGTH) {
    throw new ValidationError(
      `Content must be ${NOTE_CONTENT_MAX_LENGTH} characters or fewer`
    );
  }
  if (!normalizedTitle && !normalizedContent.trim()) {
    throw new ValidationError("Note title or content is required");
  }

  return { title: normalizedTitle, content: normalizedContent };
}

/**
 * Lists all notes belonging to the authenticated user, pinned first, then newest updated.
 */
export async function getNotes(
  userId: string,
  filter?: NotesFilter
): Promise<UserNoteItem[]> {
  assertValidUserId(userId);

  const trimmedSearch = filter?.search?.trim();

  return prisma.userNote.findMany({
    where: {
      userId,
      ...(trimmedSearch
        ? {
            OR: [
              { title: { contains: trimmedSearch, mode: "insensitive" } },
              { content: { contains: trimmedSearch, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ isPinned: "desc" }, { updatedAt: "desc" }],
  });
}

/**
 * Creates a new personal note for the user.
 */
export async function createNote(
  userId: string,
  input: CreateNoteInput
): Promise<UserNoteItem> {
  assertValidUserId(userId);

  const { title, content } = normalizeNoteFields(
    input.title ?? "",
    input.content ?? ""
  );

  return prisma.userNote.create({
    data: {
      userId,
      title,
      content,
      isPinned: Boolean(input.isPinned),
    },
  });
}

/**
 * Updates an existing user note after verifying ownership.
 */
export async function updateNote(
  userId: string,
  noteId: string,
  input: UpdateNoteInput
): Promise<UserNoteItem> {
  assertValidUserId(userId);
  assertValidNoteId(noteId);

  const existing = await prisma.userNote.findUnique({
    where: { id: noteId },
  });

  if (!existing) {
    throw new NotFoundError("Note");
  }
  if (existing.userId !== userId) {
    throw new ForbiddenError("Cannot modify another user's note");
  }

  const nextTitle = input.title !== undefined ? input.title : existing.title;
  const nextContent =
    input.content !== undefined ? input.content : existing.content;
  const { title, content } = normalizeNoteFields(nextTitle, nextContent);

  return prisma.userNote.update({
    where: { id: noteId },
    data: {
      title,
      content,
      ...(input.isPinned !== undefined ? { isPinned: input.isPinned } : {}),
    },
  });
}

/**
 * Deletes an existing user note after verifying ownership.
 */
export async function deleteNote(userId: string, noteId: string): Promise<void> {
  assertValidUserId(userId);
  assertValidNoteId(noteId);

  const existing = await prisma.userNote.findUnique({
    where: { id: noteId },
    select: { userId: true },
  });

  if (!existing) {
    throw new NotFoundError("Note");
  }
  if (existing.userId !== userId) {
    throw new ForbiddenError("Cannot delete another user's note");
  }

  await prisma.userNote.delete({
    where: { id: noteId },
  });
}
