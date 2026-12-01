import type { EnrichmentLanguageOptions, VocabularyType } from "../types/ai";

const LANGUAGE_PROMPT_NAMES: Record<string, string> = {
  "en-us": "English",
  "en-uk": "English",
  "en-gb": "English",
  en: "English",
  es: "Spanish",
  ru: "Russian",
  uk: "Ukrainian",
  de: "German",
  fr: "French",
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

function buildContextSection(contextSentence?: string): string {
  const cleanContext = contextSentence?.trim();
  if (!cleanContext) return "";

  return `\nContext sentence: "${cleanContext}"\nDetermine the exact meaning, "translation", "translations", and "cefr" strictly in this context.`;
}

export function buildWordPrompt(word: string, langOptions?: EnrichmentLanguageOptions): string {
  const cleanWord = word.trim();
  const sourceName = resolveLanguagePromptName(langOptions?.sourceLang, "English");
  const targetName = resolveLanguagePromptName(langOptions?.targetLang, "Russian");
  const contextSection = buildContextSection(langOptions?.contextSentence);

  return `Analyze the ${sourceName} word "${cleanWord}".${contextSection}
Respond with a strict JSON object matching this schema:
{
  "word": "${cleanWord}",
  "ipa": "<IPA phonetic transcription, e.g. /juːˈbɪkwɪtəs/>",
  "translation": "<Best natural ${targetName} translation>",
  "translations": [
    {
      "text": "<Natural ${targetName} translation variant>",
      "popularity": 9,
      "accuracy": 9
    }
  ],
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
1. Provide 3 to 5 translation candidates in "translations" in ${targetName}, each rated from 1 to 10 for "popularity" (how common the translation is in everyday usage) and "accuracy" (how faithfully it conveys the meaning).
2. Provide at least 2 distinct, high-quality context example sentences in ${sourceName} with ${targetName} translations.
3. The "ipa" field MUST contain the standard IPA phonetic transcription between slashes.
4. Return ONLY the raw JSON object without markdown fences, explanation, or extra whitespace.`;
}

export function buildExpressionPrompt(
  expression: string,
  langOptions?: EnrichmentLanguageOptions
): string {
  const cleanExpr = expression.trim();
  const sourceName = resolveLanguagePromptName(langOptions?.sourceLang, "English");
  const targetName = resolveLanguagePromptName(langOptions?.targetLang, "Russian");
  const contextSection = buildContextSection(langOptions?.contextSentence);

  return `Analyze the ${sourceName} idiom, phrase, or expression "${cleanExpr}".${contextSection}
Respond with a strict JSON object matching this schema:
{
  "word": "${cleanExpr}",
  "ipa": null,
  "translation": "<Best natural ${targetName} translation of the entire phrase or expression>",
  "translations": [
    {
      "text": "<Natural ${targetName} translation variant>",
      "popularity": 9,
      "accuracy": 9
    }
  ],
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
1. Provide 3 to 5 translation candidates in "translations" in ${targetName}, each rated from 1 to 10 for "popularity" (how common the translation is in everyday usage) and "accuracy" (how faithfully it conveys the meaning).
2. Provide at least 2 distinct, high-quality context example sentences in ${sourceName} with ${targetName} translations.
3. The "ipa" field must be null or omitted for multi-word expressions.
4. Return ONLY the raw JSON object without markdown fences, explanation, or extra whitespace.`;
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
