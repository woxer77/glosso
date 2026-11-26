import type { TranslationCandidate } from "../types/ai";

export const MIN_TRANSLATION_RATING = 7;
export const MAX_TRANSLATION_VARIANTS = 3;

function deduplicateCandidates(
  candidates: readonly TranslationCandidate[]
): TranslationCandidate[] {
  const byKey = new Map<string, TranslationCandidate>();

  for (const candidate of candidates) {
    const cleanText = candidate.text?.trim();
    if (!cleanText) continue;

    const popularity = Number.isFinite(candidate.popularity) ? candidate.popularity : 0;
    const accuracy = Number.isFinite(candidate.accuracy) ? candidate.accuracy : 0;
    const key = cleanText.toLowerCase();
    const existing = byKey.get(key);

    const normalized: TranslationCandidate = {
      text: cleanText,
      popularity,
      accuracy,
    };

    if (!existing || popularity + accuracy > existing.popularity + existing.accuracy) {
      byKey.set(key, normalized);
    }
  }

  return Array.from(byKey.values());
}

function compareByRatingDesc(a: TranslationCandidate, b: TranslationCandidate): number {
  const scoreDiff = b.accuracy + b.popularity - (a.accuracy + a.popularity);
  if (scoreDiff !== 0) return scoreDiff;

  const accuracyDiff = b.accuracy - a.accuracy;
  if (accuracyDiff !== 0) return accuracyDiff;

  return b.popularity - a.popularity;
}

/**
 * Selects up to 3 translation variants meeting the >= 7 popularity and accuracy threshold,
 * or falls back to the single highest-rated candidate / fallback translation.
 */
export function selectRankedTranslations(
  candidates: readonly TranslationCandidate[] | undefined,
  fallbackTranslation?: string
): string {
  const unique = candidates ? deduplicateCandidates(candidates) : [];

  if (unique.length === 0) {
    return fallbackTranslation?.trim() ?? "";
  }

  const strong = unique
    .filter(
      (c) => c.popularity >= MIN_TRANSLATION_RATING && c.accuracy >= MIN_TRANSLATION_RATING
    )
    .sort(compareByRatingDesc);

  if (strong.length > 0) {
    return strong
      .slice(0, MAX_TRANSLATION_VARIANTS)
      .map((c) => c.text)
      .join(", ");
  }

  const best = [...unique].sort(compareByRatingDesc)[0];
  return best ? best.text : (fallbackTranslation?.trim() ?? "");
}
