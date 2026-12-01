import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { deleteAudioFromUploadThing } from "@/lib/uploadthing";
import {
  BatchLimitExceededError,
  NotFoundError,
  ValidationError,
  ForbiddenError,
  ConflictError,
} from "@/lib/errors";
import { enrichWordOrExpression, type AIServiceOptions } from "@/modules/ai";
import { getSettings } from "@/modules/settings/server";
import { translateService } from "@/modules/translate/services/translate-service";
import {
  VOCABULARY_BATCH_MAX_ITEMS,
  type VocabularyItem,
  type VocabularyFilter,
  type AddVocabularyInput,
  type UpdateVocabularyInput,
  type MasteryLevel,
  type TranslationRatingItem,
  type VocabularyType,
} from "../types/vocabulary";

const VALID_MASTERY_LEVELS: readonly MasteryLevel[] = ["weak", "medium", "strong"];

function parseTranslationDetails(raw: unknown): TranslationRatingItem[] | null {
  if (!Array.isArray(raw)) return null;

  const parsed: TranslationRatingItem[] = [];
  for (const entry of raw) {
    if (
      typeof entry === "object" &&
      entry !== null &&
      "text" in entry &&
      "score" in entry &&
      typeof (entry as { text: unknown }).text === "string" &&
      typeof (entry as { score: unknown }).score === "number" &&
      Number.isFinite((entry as { score: unknown }).score)
    ) {
      parsed.push({
        text: (entry as { text: string }).text,
        score: (entry as { score: number }).score,
      });
    }
  }

  return parsed.length > 0 ? parsed : null;
}

export function mapVocabularyItem(
  record: Prisma.VocabularyItemGetPayload<{ include: { examples: true } }>
): VocabularyItem {
  return {
    ...record,
    translationDetails: parseTranslationDetails(record.translationDetails),
  };
}

export async function assertBatchAcceptsItem(
  db: Pick<Prisma.TransactionClient, "vocabularyBatch" | "vocabularyItem">,
  userId: string,
  batchId: string,
  itemType: VocabularyType
): Promise<MasteryLevel> {
  const batch = await db.vocabularyBatch.findUnique({
    where: { id: batchId },
    select: { userId: true, type: true, mastery: true },
  });

  if (!batch) {
    throw new NotFoundError("Vocabulary batch");
  }
  if (batch.userId !== userId) {
    throw new ForbiddenError("Cannot assign vocabulary item to another user's batch");
  }
  if (batch.type !== itemType) {
    throw new ValidationError("Vocabulary item type does not match batch type");
  }

  const currentCount = await db.vocabularyItem.count({
    where: { batchId },
  });
  if (currentCount >= VOCABULARY_BATCH_MAX_ITEMS) {
    throw new BatchLimitExceededError();
  }

  return batch.mastery;
}

export async function getVocabulary(
  userId: string,
  filter?: VocabularyFilter
): Promise<VocabularyItem[]> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }

  const where: {
    userId: string;
    type?: "word" | "expression";
    mastery?: MasteryLevel;
    OR?: Array<{
      text?: { contains: string; mode: "insensitive" };
      translation?: { contains: string; mode: "insensitive" };
    }>;
  } = { userId };

  if (filter?.type) {
    where.type = filter.type;
  }

  if (filter?.mastery) {
    where.mastery = filter.mastery;
  }

  if (filter?.search) {
    const trimmed = filter.search.trim();
    if (trimmed) {
      where.OR = [
        { text: { contains: trimmed, mode: "insensitive" } },
        { translation: { contains: trimmed, mode: "insensitive" } },
      ];
    }
  }

  const records = await prisma.vocabularyItem.findMany({
    where,
    include: {
      examples: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return records.map(mapVocabularyItem);
}

export async function getVocabularyItemById(
  userId: string,
  id: string
): Promise<VocabularyItem> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!id || typeof id !== "string") {
    throw new ValidationError("Vocabulary item ID is required");
  }

  const item = await prisma.vocabularyItem.findUnique({
    where: { id },
    include: {
      examples: true,
    },
  });

  if (!item) {
    throw new NotFoundError("Vocabulary item");
  }

  // Prevent cross-tenant data leakage by enforcing tenant ownership
  if (item.userId !== userId) {
    throw new ForbiddenError("Access to vocabulary item forbidden");
  }

  return mapVocabularyItem(item);
}

export async function resolveContextSentenceTranslation(
  contextSentence: string,
  targetLang?: string,
  sourceLang?: string,
  customDeeplKey?: string,
  translator: (
    text: string,
    targetLang?: string,
    customKey?: string,
    providerPreference?: "auto" | "deepl" | "mymemory",
    sourceLang?: string
  ) => Promise<{ translatedText: string }> = (t, tgt, key, pref, src) =>
    translateService.translateText(t, tgt, key, pref, src)
): Promise<string> {
  const trimmed = contextSentence.trim();
  if (!trimmed) return "";
  try {
    const result = await translator(trimmed, targetLang, customDeeplKey, "auto", sourceLang);
    return result.translatedText?.trim() || "";
  } catch {
    return "";
  }
}

export async function addVocabularyItem(
  userId: string,
  input: AddVocabularyInput
): Promise<VocabularyItem> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }

  const trimmedText = input?.text?.trim();
  if (!trimmedText) {
    throw new ValidationError("Vocabulary text is required");
  }

  if (input.type !== "word" && input.type !== "expression") {
    throw new ValidationError("Invalid vocabulary type");
  }

  let resolvedMastery: MasteryLevel = "weak";
  if (input.mastery !== undefined) {
    if (!VALID_MASTERY_LEVELS.includes(input.mastery)) {
      throw new ValidationError("Invalid mastery level");
    }
    resolvedMastery = input.mastery;
  }

  const existing = await prisma.vocabularyItem.findUnique({
    where: {
      userId_text_type: {
        userId,
        text: trimmedText,
        type: input.type,
      },
    },
  });

  if (existing) {
    throw new ConflictError(`Vocabulary item "${trimmedText}" already exists`);
  }

  const trimmedBatchId = input.batchId?.trim() || null;
  if (trimmedBatchId) {
    resolvedMastery = await assertBatchAcceptsItem(
      prisma,
      userId,
      trimmedBatchId,
      input.type
    );
  }

  let enrichedTranslation = input.translation?.trim();
  let translationDetails: TranslationRatingItem[] | undefined = undefined;
  let enrichedIpa: string | null = input.ipa?.trim() ?? null;
  let enrichedCefr = input.cefr?.trim() || "B1";
  const examplesToCreate: Array<{ en: string; ru: string }> = [];

  let userSettings: Awaited<ReturnType<typeof getSettings>> | null = null;
  if (userId) {
    try {
      userSettings = await getSettings(userId);
    } catch {
      // Fallback to default language pair and env keys
    }
  }

  const trimmedContext = input.contextSentence?.trim();
  const contextTranslationPromise = trimmedContext
    ? resolveContextSentenceTranslation(
        trimmedContext,
        userSettings?.nativeLang,
        userSettings?.targetLang,
        userSettings?.customDeeplApiKey ?? undefined
      )
    : Promise.resolve("");

  // Enrich via AI cascade; failures fallback to defaults so card creation is never blocked
  try {
    const aiOptions: AIServiceOptions = {
      ...(trimmedContext ? { contextSentence: trimmedContext } : {}),
    };
    if (typeof input.customApiKey === "string" && input.customApiKey.trim()) {
      const trimmedKey = input.customApiKey.trim();
      if (trimmedKey.startsWith("gsk_")) {
        aiOptions.customGroqApiKey = trimmedKey;
      } else {
        aiOptions.customGeminiApiKey = trimmedKey;
      }
    }

    if (userSettings) {
      aiOptions.sourceLang = userSettings.targetLang;
      aiOptions.targetLang = userSettings.nativeLang;
      if (!input.customApiKey) {
        if (userSettings.customGroqApiKey) {
          aiOptions.customGroqApiKey = userSettings.customGroqApiKey;
        }
        if (userSettings.customGeminiApiKey) {
          aiOptions.customGeminiApiKey = userSettings.customGeminiApiKey;
        }
      }
    }

    const [aiResult, contextTranslation] = await Promise.all([
      enrichWordOrExpression(trimmedText, input.type, aiOptions),
      contextTranslationPromise,
    ]);

    if (trimmedContext) {
      examplesToCreate.push({
        en: trimmedContext,
        ru: contextTranslation,
      });
    }

    if (!enrichedTranslation && aiResult.translation) {
      enrichedTranslation = aiResult.translation;
      if (Array.isArray(aiResult.translationDetails) && aiResult.translationDetails.length > 0) {
        translationDetails = aiResult.translationDetails;
      }
    }
    if (!enrichedIpa && input.type === "word" && aiResult.ipa) {
      enrichedIpa = aiResult.ipa;
    }
    if (!input.cefr?.trim() && aiResult.cefr) {
      enrichedCefr = aiResult.cefr;
    }

    if (Array.isArray(aiResult.examples)) {
      for (const ex of aiResult.examples) {
        if (
          ex.en &&
          ex.ru &&
          !examplesToCreate.some(
            (item) => item.en.toLowerCase() === ex.en.toLowerCase()
          )
        ) {
          examplesToCreate.push({
            en: ex.en.trim(),
            ru: ex.ru.trim(),
          });
        }
      }
    }
  } catch {
    // External AI provider outage should not degrade card persistence
    if (trimmedContext && examplesToCreate.length === 0) {
      const contextTranslation = await contextTranslationPromise;
      examplesToCreate.push({
        en: trimmedContext,
        ru: contextTranslation,
      });
    }
  }

  const finalTranslation = enrichedTranslation || trimmedText;
  const trimmedAudioUrl = input.audioUrl?.trim() || null;
  const trimmedAudioKey = input.audioKey?.trim() || null;

  try {
    const createPayload = {
      userId,
      type: input.type,
      text: trimmedText,
      translation: finalTranslation,
      ...(translationDetails
        ? { translationDetails: translationDetails as unknown as Prisma.InputJsonValue }
        : {}),
      // IPA is semantically meaningful only for single words per contracts
      ipa: input.type === "word" ? enrichedIpa : null,
      cefr: enrichedCefr,
      mastery: resolvedMastery,
      ...(trimmedAudioUrl ? { audioUrl: trimmedAudioUrl } : {}),
      ...(trimmedAudioKey ? { audioKey: trimmedAudioKey } : {}),
      ...(trimmedBatchId ? { batchId: trimmedBatchId } : {}),
      examples: {
        create: examplesToCreate.map((ex) => ({
          en: ex.en,
          ru: ex.ru,
        })),
      },
    };

    const created = trimmedBatchId
      ? await prisma.$transaction(async (tx) => {
          // Re-check batch capacity atomically so concurrent requests cannot exceed 15 items
          const batchMastery = await assertBatchAcceptsItem(
            tx,
            userId,
            trimmedBatchId,
            input.type
          );
          return tx.vocabularyItem.create({
            data: { ...createPayload, mastery: batchMastery },
            include: { examples: true },
          });
        })
      : await prisma.vocabularyItem.create({
          data: createPayload,
          include: { examples: true },
        });
    return mapVocabularyItem(created);
  } catch (error) {
    // Catch database-level unique collision under concurrent duplicate submissions
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "P2002"
    ) {
      throw new ConflictError(`Vocabulary item "${trimmedText}" already exists`);
    }
    throw error;
  }
}

export async function updateMastery(
  userId: string,
  id: string,
  mastery: MasteryLevel
): Promise<VocabularyItem> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!id || typeof id !== "string") {
    throw new ValidationError("Vocabulary item ID is required");
  }
  if (!VALID_MASTERY_LEVELS.includes(mastery)) {
    throw new ValidationError("Invalid mastery level");
  }

  const item = await prisma.vocabularyItem.findUnique({
    where: { id },
  });

  if (!item) {
    throw new NotFoundError("Vocabulary item");
  }

  if (item.userId !== userId) {
    throw new ForbiddenError("Cannot modify vocabulary item belonging to another user");
  }

  const shouldDetachFromBatch = item.batchId !== null && item.mastery !== mastery;

  const updated = await prisma.vocabularyItem.update({
    where: { id },
    data: {
      mastery,
      ...(shouldDetachFromBatch ? { batchId: null } : {}),
    },
    include: {
      examples: true,
    },
  });
  return mapVocabularyItem(updated);
}

export async function updateVocabularyItem(
  userId: string,
  id: string,
  data: UpdateVocabularyInput
): Promise<VocabularyItem> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!id || typeof id !== "string") {
    throw new ValidationError("Vocabulary item ID is required");
  }

  const item = await prisma.vocabularyItem.findUnique({
    where: { id },
  });

  if (!item) {
    throw new NotFoundError("Vocabulary item");
  }

  if (item.userId !== userId) {
    throw new ForbiddenError("Cannot modify vocabulary item belonging to another user");
  }

  const updateData: {
    translation?: string;
    ipa?: string | null;
    cefr?: string;
    mastery?: MasteryLevel;
    batchId?: null;
  } = {};

  if (data.translation !== undefined) {
    const trimmed = data.translation.trim();
    if (!trimmed) {
      throw new ValidationError("Translation cannot be empty");
    }
    updateData.translation = trimmed;
  }

  if (data.ipa !== undefined) {
    updateData.ipa = data.ipa ? data.ipa.trim() : null;
  }

  if (data.cefr !== undefined) {
    const trimmedCefr = data.cefr.trim();
    if (trimmedCefr) {
      updateData.cefr = trimmedCefr;
    }
  }

  if (data.mastery !== undefined) {
    if (!VALID_MASTERY_LEVELS.includes(data.mastery)) {
      throw new ValidationError("Invalid mastery level");
    }
    updateData.mastery = data.mastery;
    if (item.batchId !== null && item.mastery !== data.mastery) {
      updateData.batchId = null;
    }
  }

  const updated = await prisma.vocabularyItem.update({
    where: { id },
    data: updateData,
    include: {
      examples: true,
    },
  });
  return mapVocabularyItem(updated);
}

export async function deleteVocabularyItem(
  userId: string,
  id: string
): Promise<void> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!id || typeof id !== "string") {
    throw new ValidationError("Vocabulary item ID is required");
  }

  const item = await prisma.vocabularyItem.findUnique({
    where: { id },
  });

  if (!item) {
    throw new NotFoundError("Vocabulary item");
  }

  if (item.userId !== userId) {
    throw new ForbiddenError("Cannot delete vocabulary item belonging to another user");
  }

  // Associated ContextExample records are removed automatically via schema cascade
  await prisma.vocabularyItem.delete({
    where: { id },
  });

  if (item.audioKey) {
    // Cleanup remote audio after DB deletion so transient storage issues never block card removal
    await deleteAudioFromUploadThing(item.audioKey).catch((err) => {
      console.error("[VocabularyService] Failed to delete audio from UploadThing:", err);
    });
  }
}
