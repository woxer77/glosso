export const UPLOADTHING_MAX_AUDIO_BYTES = 10 * 1024 * 1024;
export const VOCABULARY_BATCH_MAX_ITEMS = 15;
export const QUIZ_MIN_ITEMS = 6;

export type VocabularyType = "word" | "expression";
export type MasteryLevel = "weak" | "medium" | "strong";

export interface VocabularyBatch {
  id: string;
  userId: string;
  type: VocabularyType;
  mastery: MasteryLevel;
  title: string;
  itemCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateVocabularyBatchInput {
  type: VocabularyType;
  mastery?: MasteryLevel;
  title?: string;
}

export interface UpdateVocabularyBatchInput {
  title?: string;
  mastery?: MasteryLevel;
}

export interface VocabularyModalInitialValues {
  text?: string;
  contextSentence?: string;
  mastery?: MasteryLevel;
}

export interface ContextExample {
  id: string;
  vocabularyItemId: string;
  en: string;
  ru: string;
}

export interface TranslationRatingItem {
  text: string;
  score: number;
}

export interface VocabularyItem {
  id: string;
  userId: string;
  type: VocabularyType;
  text: string;
  translation: string;
  translationDetails?: TranslationRatingItem[] | null;
  ipa?: string | null;
  cefr?: string | null;
  mastery: MasteryLevel;
  audioUrl?: string | null;
  audioKey?: string | null;
  batchId?: string | null;
  examples: ContextExample[];
  createdAt: Date;
  updatedAt: Date;
}

export type VocabularyItemWithExamples = VocabularyItem;

export interface VocabularyFilter {
  type?: VocabularyType;
  mastery?: MasteryLevel;
  search?: string;
}

export interface AddVocabularyInput {
  text: string;
  type: VocabularyType;
  translation?: string;
  ipa?: string;
  cefr?: string;
  mastery?: MasteryLevel;
  contextSentence?: string;
  customApiKey?: string;
  audioUrl?: string;
  audioKey?: string;
  batchId?: string | null;
}

export interface UpdateVocabularyInput {
  translation?: string;
  ipa?: string;
  cefr?: string;
  mastery?: MasteryLevel;
}

export interface UpdateMasteryInput {
  mastery: MasteryLevel;
}

export interface VocabularyService {
  getVocabulary(userId: string, filter?: VocabularyFilter): Promise<VocabularyItem[]>;
  addVocabularyItem(userId: string, input: AddVocabularyInput): Promise<VocabularyItem>;
  updateMastery(userId: string, id: string, mastery: MasteryLevel): Promise<VocabularyItem>;
  updateVocabularyItem(userId: string, id: string, data: UpdateVocabularyInput): Promise<VocabularyItem>;
  deleteVocabularyItem(userId: string, id: string): Promise<void>;
  getVocabularyItemById(userId: string, id: string): Promise<VocabularyItem>;
}
