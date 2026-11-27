import type { MasteryLevel, VocabularyType } from "@/modules/vocabulary";
import { parseTokens, type SentenceToken } from "../components/tokenized-sentence";

export interface HighlightVocabularyItem {
  text: string;
  type: VocabularyType;
  mastery: MasteryLevel;
}

export function resolveTokenHighlights(
  tokens: readonly SentenceToken[],
  items: readonly HighlightVocabularyItem[]
): Array<MasteryLevel | null> {
  const highlights: Array<MasteryLevel | null> = new Array(tokens.length).fill(null);
  if (tokens.length === 0 || items.length === 0) {
    return highlights;
  }

  const wordEntries = tokens
    .filter((token) => token.isWord)
    .map((token) => ({
      index: token.index,
      lower: token.text.toLowerCase(),
    }));

  if (wordEntries.length === 0) {
    return highlights;
  }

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
      for (let tokIdx = startTokenIndex; tokIdx <= endTokenIndex; tokIdx += 1) {
        if (highlights[tokIdx] === null) {
          highlights[tokIdx] = item.mastery;
        }
      }
    }
  }

  const wordMasteryMap = new Map<string, MasteryLevel>();
  for (const item of items) {
    if (item.type !== "word") continue;
    const normalized = item.text.trim().toLowerCase();
    if (normalized && !wordMasteryMap.has(normalized)) {
      wordMasteryMap.set(normalized, item.mastery);
    }
  }

  for (const entry of wordEntries) {
    if (highlights[entry.index] !== null) continue;
    const mastery = wordMasteryMap.get(entry.lower);
    if (mastery) {
      highlights[entry.index] = mastery;
    }
  }

  return highlights;
}
