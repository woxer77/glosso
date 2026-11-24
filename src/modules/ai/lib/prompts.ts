import type { EnrichmentLanguageOptions, VocabularyType } from "../types/ai";

const LANGUAGE_PROMPT_NAMES: Record<string, string> = {
  "en-us": "English",
  "en-uk": "English",
  "en-gb": "English",
  en: "English",
  ru: "Russian",
  de: "German",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  zh: "Chinese",
  ja: "Japanese",
};

/** Maps a language code (e.g. "en-US", "de") to a human-readable prompt language name. */
export function resolveLanguagePromptName(code: string | undefined, fallback: string): string {
  const trimmed = code?.trim();
  if (!trimmed) return fallback;

  const lower = trimmed.toLowerCase();
  if (LANGUAGE_PROMPT_NAMES[lower]) {
    return LANGUAGE_PROMPT_NAMES[lower];
  }

  const baseCode = lower.split("-")[0];
  if (baseCode && LANGUAGE_PROMPT_NAMES[baseCode]) {
    return LANGUAGE_PROMPT_NAMES[baseCode];
  }

  return trimmed;
}

export function buildWordPrompt(word: string, langOptions?: EnrichmentLanguageOptions): string {
  const cleanWord = word.trim();
  const sourceName = resolveLanguagePromptName(langOptions?.sourceLang, "English");
  const targetName = resolveLanguagePromptName(langOptions?.targetLang, "Russian");

  return `Analyze the ${sourceName} word "${cleanWord}".
Respond with a strict JSON object matching this schema:
{
  "word": "${cleanWord}",
  "ipa": "<IPA phonetic transcription, e.g. /juːˈbɪkwɪtəs/>",
  "translation": "<Natural ${targetName} translation, multiple comma-separated variants if common>",
  "cefr": "<CEFR level strictly one of: A1, A2, B1, B2, C1, C2>",
  "examples": [
    {
      "en": "<Clear, authentic ${sourceName} sentence using the word '${cleanWord}'>",
      "ru": "<Accurate ${targetName} translation of the sentence>"
    },
    {
      "en": "<Second distinct ${sourceName} sentence using the word '${cleanWord}'>",
      "ru": "<Accurate ${targetName} translation of the second sentence>"
    }
  ]
}
Requirements:
1. Provide at least 2 distinct, high-quality context example sentences in ${sourceName} with ${targetName} translations.
2. The "ipa" field MUST contain the standard IPA phonetic transcription between slashes.
3. Return ONLY the raw JSON object without markdown fences, explanation, or extra whitespace.`;
}

export function buildExpressionPrompt(
  expression: string,
  langOptions?: EnrichmentLanguageOptions
): string {
  const cleanExpr = expression.trim();
  const sourceName = resolveLanguagePromptName(langOptions?.sourceLang, "English");
  const targetName = resolveLanguagePromptName(langOptions?.targetLang, "Russian");

  return `Analyze the ${sourceName} idiom, phrase, or expression "${cleanExpr}".
Respond with a strict JSON object matching this schema:
{
  "word": "${cleanExpr}",
  "ipa": null,
  "translation": "<Natural ${targetName} translation of the entire phrase or expression>",
  "cefr": "<CEFR level strictly one of: A1, A2, B1, B2, C1, C2>",
  "examples": [
    {
      "en": "<Clear, authentic ${sourceName} sentence using '${cleanExpr}'>",
      "ru": "<Accurate ${targetName} translation of the sentence>"
    },
    {
      "en": "<Second distinct ${sourceName} sentence using '${cleanExpr}'>",
      "ru": "<Accurate ${targetName} translation of the second sentence>"
    }
  ]
}
Requirements:
1. Provide at least 2 distinct, high-quality context example sentences in ${sourceName} with ${targetName} translations.
2. The "ipa" field must be null or omitted for multi-word expressions.
3. Return ONLY the raw JSON object without markdown fences, explanation, or extra whitespace.`;
}

export function buildEnrichmentPrompt(
  text: string,
  type: VocabularyType,
  langOptions?: EnrichmentLanguageOptions
): string {
  if (type === "expression") {
    return buildExpressionPrompt(text, langOptions);
  }
  return buildWordPrompt(text, langOptions);
}
