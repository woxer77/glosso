export type VocabularyType = "word" | "expression";

export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export interface ContextExample {
  en: string;
  ru: string;
}

export interface TranslationCandidate {
  text: string;
  popularity: number;
  accuracy: number;
}

export interface TranslationRatingItem {
  text: string;
  score: number;
}

export interface AIEnrichmentResult {
  word: string;
  ipa?: string;
  translation: string;
  translations?: TranslationCandidate[];
  translationDetails?: TranslationRatingItem[];
  cefr: string;
  examples: ContextExample[];
  modelUsed: string;
}

export type AIProvider = "groq" | "gemini";

export interface ModelCandidate {
  readonly id: string;
  readonly provider: AIProvider;
  readonly model: string;
  readonly timeoutMs: number;
}

export interface EnrichmentLanguageOptions {
  sourceLang?: string;
  targetLang?: string;
  contextSentence?: string;
}

export interface AIServiceOptions extends EnrichmentLanguageOptions {
  customGroqApiKey?: string | null;
  customGeminiApiKey?: string | null;
  timeoutMs?: number;
}
