import type { VocabularyType } from "../types/ai";

export function buildWordPrompt(word: string): string {
  const cleanWord = word.trim();
  return `Analyze the English word "${cleanWord}".
Respond with a strict JSON object matching this schema:
{
  "word": "${cleanWord}",
  "ipa": "<IPA phonetic transcription, e.g. /juːˈbɪkwɪtəs/>",
  "translation": "<Natural Russian translation, multiple comma-separated variants if common>",
  "cefr": "<CEFR level strictly one of: A1, A2, B1, B2, C1, C2>",
  "examples": [
    {
      "en": "<Clear, authentic English sentence using the word '${cleanWord}'>",
      "ru": "<Accurate Russian translation of the sentence>"
    },
    {
      "en": "<Second distinct English sentence using the word '${cleanWord}'>",
      "ru": "<Accurate Russian translation of the second sentence>"
    }
  ]
}
Requirements:
1. Provide at least 2 distinct, high-quality context example sentences with Russian translations.
2. The "ipa" field MUST contain the standard IPA phonetic transcription between slashes.
3. Return ONLY the raw JSON object without markdown fences, explanation, or extra whitespace.`;
}

export function buildExpressionPrompt(expression: string): string {
  const cleanExpr = expression.trim();
  return `Analyze the English idiom, phrase, or expression "${cleanExpr}".
Respond with a strict JSON object matching this schema:
{
  "word": "${cleanExpr}",
  "ipa": null,
  "translation": "<Natural Russian translation of the entire phrase or expression>",
  "cefr": "<CEFR level strictly one of: A1, A2, B1, B2, C1, C2>",
  "examples": [
    {
      "en": "<Clear, authentic English sentence using '${cleanExpr}'>",
      "ru": "<Accurate Russian translation of the sentence>"
    },
    {
      "en": "<Second distinct English sentence using '${cleanExpr}'>",
      "ru": "<Accurate Russian translation of the second sentence>"
    }
  ]
}
Requirements:
1. Provide at least 2 distinct, high-quality context example sentences with Russian translations.
2. The "ipa" field must be null or omitted for multi-word expressions.
3. Return ONLY the raw JSON object without markdown fences, explanation, or extra whitespace.`;
}

export function buildEnrichmentPrompt(text: string, type: VocabularyType): string {
  if (type === "expression") {
    return buildExpressionPrompt(text);
  }
  return buildWordPrompt(text);
}
