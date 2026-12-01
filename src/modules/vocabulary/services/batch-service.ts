import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import type {
  CreateVocabularyBatchInput,
  MasteryLevel,
  UpdateVocabularyBatchInput,
  VocabularyBatch,
  VocabularyItem,
  VocabularyType,
} from "../types/vocabulary";
import { assertBatchAcceptsItem, mapVocabularyItem } from "./vocabulary-service";

const VALID_VOCABULARY_TYPES: readonly VocabularyType[] = ["word", "expression"];
const VALID_MASTERY_LEVELS: readonly MasteryLevel[] = ["weak", "medium", "strong"];
const BATCH_TITLE_MAX_LENGTH = 120;
const DEFAULT_BATCH_TITLE = "Batch";

function mapVocabularyBatch(
  record: Prisma.VocabularyBatchGetPayload<{
    include: { _count: { select: { items: true } } };
  }>
): VocabularyBatch {
  return {
    id: record.id,
    userId: record.userId,
    type: record.type,
    mastery: record.mastery,
    title: record.title,
    itemCount: record._count.items,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function assertValidUserId(userId: string): void {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
}

function assertValidBatchId(batchId: string): string {
  const trimmed = typeof batchId === "string" ? batchId.trim() : "";
  if (!trimmed) {
    throw new ValidationError("Batch ID is required");
  }
  return trimmed;
}

function resolveBatchTitle(title: string | undefined): string {
  if (title === undefined) {
    return DEFAULT_BATCH_TITLE;
  }
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (!trimmed) {
    return DEFAULT_BATCH_TITLE;
  }
  if (trimmed.length > BATCH_TITLE_MAX_LENGTH) {
    throw new ValidationError(
      `Batch title must be ${BATCH_TITLE_MAX_LENGTH} characters or fewer`
    );
  }
  return trimmed;
}

function assertValidTitle(title: string): string {
  const trimmed = typeof title === "string" ? title.trim() : "";
  if (!trimmed) {
    throw new ValidationError("Batch title is required");
  }
  if (trimmed.length > BATCH_TITLE_MAX_LENGTH) {
    throw new ValidationError(
      `Batch title must be ${BATCH_TITLE_MAX_LENGTH} characters or fewer`
    );
  }
  return trimmed;
}

export async function getVocabularyBatches(
  userId: string,
  type?: VocabularyType
): Promise<VocabularyBatch[]> {
  assertValidUserId(userId);

  if (type !== undefined && !VALID_VOCABULARY_TYPES.includes(type)) {
    throw new ValidationError("Invalid vocabulary type");
  }

  const records = await prisma.vocabularyBatch.findMany({
    where: {
      userId,
      ...(type ? { type } : {}),
    },
    include: {
      _count: {
        select: { items: true },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return records.map(mapVocabularyBatch);
}

export async function createVocabularyBatch(
  userId: string,
  input: CreateVocabularyBatchInput
): Promise<VocabularyBatch> {
  assertValidUserId(userId);

  if (!input || !VALID_VOCABULARY_TYPES.includes(input.type)) {
    throw new ValidationError("Invalid vocabulary type");
  }

  const title = resolveBatchTitle(input.title);

  let mastery: MasteryLevel = "weak";
  if (input.mastery !== undefined) {
    if (!VALID_MASTERY_LEVELS.includes(input.mastery)) {
      throw new ValidationError("Invalid mastery level");
    }
    mastery = input.mastery;
  }

  const created = await prisma.vocabularyBatch.create({
    data: {
      userId,
      type: input.type,
      mastery,
      title,
    },
    include: {
      _count: {
        select: { items: true },
      },
    },
  });

  return mapVocabularyBatch(created);
}

export async function updateVocabularyBatch(
  userId: string,
  batchId: string,
  data: UpdateVocabularyBatchInput
): Promise<VocabularyBatch> {
  assertValidUserId(userId);
  const validBatchId = assertValidBatchId(batchId);

  const updateData: { title?: string; mastery?: MasteryLevel } = {};

  if (data.title !== undefined) {
    updateData.title = assertValidTitle(data.title);
  }

  if (data.mastery !== undefined) {
    if (!VALID_MASTERY_LEVELS.includes(data.mastery)) {
      throw new ValidationError("Invalid mastery level");
    }
    updateData.mastery = data.mastery;
  }

  if (updateData.title === undefined && updateData.mastery === undefined) {
    throw new ValidationError("At least one field (title or mastery) must be provided");
  }

  const existing = await prisma.vocabularyBatch.findUnique({
    where: { id: validBatchId },
    select: { userId: true },
  });

  if (!existing) {
    throw new NotFoundError("Vocabulary batch");
  }
  if (existing.userId !== userId) {
    throw new ForbiddenError("Cannot modify vocabulary batch belonging to another user");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const batch = await tx.vocabularyBatch.update({
      where: { id: validBatchId },
      data: updateData,
      include: {
        _count: {
          select: { items: true },
        },
      },
    });

    if (updateData.mastery !== undefined) {
      await tx.vocabularyItem.updateMany({
        where: { batchId: validBatchId, userId },
        data: { mastery: updateData.mastery },
      });
    }

    return batch;
  });

  return mapVocabularyBatch(updated);
}

export async function deleteVocabularyBatch(
  userId: string,
  batchId: string
): Promise<void> {
  assertValidUserId(userId);
  const validBatchId = assertValidBatchId(batchId);

  const existing = await prisma.vocabularyBatch.findUnique({
    where: { id: validBatchId },
    select: { userId: true },
  });

  if (!existing) {
    throw new NotFoundError("Vocabulary batch");
  }
  if (existing.userId !== userId) {
    throw new ForbiddenError("Cannot delete vocabulary batch belonging to another user");
  }

  // Schema uses onDelete: SetNull on VocabularyItem.batch, so cards remain unlinked
  await prisma.vocabularyBatch.delete({
    where: { id: validBatchId },
  });
}

export async function assignItemToBatch(
  userId: string,
  itemId: string,
  batchId: string | null
): Promise<VocabularyItem> {
  assertValidUserId(userId);
  const trimmedItemId = typeof itemId === "string" ? itemId.trim() : "";
  if (!trimmedItemId) {
    throw new ValidationError("Vocabulary item ID is required");
  }

  const targetBatchId =
    batchId === null ? null : assertValidBatchId(batchId);

  return prisma.$transaction(async (tx) => {
    const item = await tx.vocabularyItem.findUnique({
      where: { id: trimmedItemId },
      include: { examples: true },
    });

    if (!item) {
      throw new NotFoundError("Vocabulary item");
    }
    if (item.userId !== userId) {
      throw new ForbiddenError("Cannot modify vocabulary item belonging to another user");
    }

    if (targetBatchId === null) {
      const unlinked = await tx.vocabularyItem.update({
        where: { id: trimmedItemId },
        data: { batchId: null },
        include: { examples: true },
      });
      return mapVocabularyItem(unlinked);
    }

    if (item.batchId === targetBatchId) {
      const batch = await tx.vocabularyBatch.findUnique({
        where: { id: targetBatchId },
        select: { userId: true, mastery: true },
      });
      if (!batch) {
        throw new NotFoundError("Vocabulary batch");
      }
      if (batch.userId !== userId) {
        throw new ForbiddenError("Cannot assign vocabulary item to another user's batch");
      }
      if (item.mastery === batch.mastery) {
        return mapVocabularyItem(item);
      }
      const synced = await tx.vocabularyItem.update({
        where: { id: trimmedItemId },
        data: { mastery: batch.mastery },
        include: { examples: true },
      });
      return mapVocabularyItem(synced);
    }

    const batchMastery = await assertBatchAcceptsItem(
      tx,
      userId,
      targetBatchId,
      item.type
    );

    const assigned = await tx.vocabularyItem.update({
      where: { id: trimmedItemId },
      data: {
        batchId: targetBatchId,
        mastery: batchMastery,
      },
      include: { examples: true },
    });

    return mapVocabularyItem(assigned);
  });
}
