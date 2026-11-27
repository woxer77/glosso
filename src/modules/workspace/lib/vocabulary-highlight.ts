import type { MasteryLevel, VocabularyType } from "@/modules/vocabulary";
import { parseTokens, type SentenceToken } from "../components/tokenized-sentence";

export interface HighlightVocabularyItem {
  id?: string;
  text: string;
  type: VocabularyType;
  mastery: MasteryLevel;
  translation?: string;
  ipa?: string | null;
  cefr?: string | null;
}

export interface TokenHighlightMatch {
  matchId: string;
  item: HighlightVocabularyItem;
}

export function resolveTokenHighlightMatches(
  tokens: readonly SentenceToken[],
  items: readonly HighlightVocabularyItem[]
): Array<TokenHighlightMatch | null> {
  const matches: Array<TokenHighlightMatch | null> = new Array(tokens.length).fill(null);
  if (tokens.length === 0 || items.length === 0) {
    return matches;
  }

  const wordEntries = tokens
    .filter((token) => token.isWord)
    .map((token) => ({
      index: token.index,
      lower: token.text.toLowerCase(),
    }));

  if (wordEntries.length === 0) {
    return matches;
  }

  let matchCounter = 0;

  // Match multi-word expressions first so they take precedence over individual words
  for (const item of items) {
    if (item.type !== "expression") continue;

    const exprWords = parseTokens(item.text)
      .filter((token) => token.isWord)
      .map((token) => token.text.toLowerCase());

    if (exprWords.length === 0 || exprWords.length > wordEntries.length) continue;

    for (let i = 0; i <= wordEntries.length - exprWords.length; i += 1) {
      const matched = exprWords.every(
        (exprWord, offset) => wordEntries[i + offset]?.lower === exprWord
      );
      if (!matched) continue;

      const startTokenIndex = wordEntries[i]!.index;
      const endTokenIndex = wordEntries[i + exprWords.length - 1]!.index;
      const hasConflict = matches
        .slice(startTokenIndex, endTokenIndex + 1)
        .some((entry) => entry !== null);
      if (hasConflict) continue;

      matchCounter += 1;
      const matchEntry: TokenHighlightMatch = {
        matchId: `expr-${matchCounter}`,
        item,
      };
      for (let tokIdx = startTokenIndex; tokIdx <= endTokenIndex; tokIdx += 1) {
        matches[tokIdx] = matchEntry;
      }
    }
  }

  const wordItemMap = new Map<string, HighlightVocabularyItem>();
  for (const item of items) {
    if (item.type !== "word") continue;
    const normalized = item.text.trim().toLowerCase();
    if (normalized && !wordItemMap.has(normalized)) {
      wordItemMap.set(normalized, item);
    }
  }

  for (const entry of wordEntries) {
    if (matches[entry.index] !== null) continue;
    const matchedItem = wordItemMap.get(entry.lower);
    if (matchedItem) {
      matchCounter += 1;
      matches[entry.index] = {
        matchId: `word-${matchCounter}`,
        item: matchedItem,
      };
    }
  }

  return matches;
}

export function resolveTokenHighlights(
  tokens: readonly SentenceToken[],
  items: readonly HighlightVocabularyItem[]
): Array<MasteryLevel | null> {
  return resolveTokenHighlightMatches(tokens, items).map(
    (match) => match?.item.mastery ?? null
  );
}
