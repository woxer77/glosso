"use client";

import { useCallback, useEffect, useState } from "react";

export const VOCABULARY_SWAP_STORAGE_KEYS = {
  word: "glosso_words_swap_order",
  expression: "glosso_expressions_swap_order",
} as const;

export function readVocabularySwapPreference(storageKey: string): boolean {
  if (typeof window === "undefined" || !window.localStorage) {
    return false;
  }

  try {
    return window.localStorage.getItem(storageKey) === "true";
  } catch {
    return false;
  }
}

export function writeVocabularySwapPreference(storageKey: string, isSwapped: boolean): void {
  if (typeof window === "undefined" || !window.localStorage) {
    return;
  }

  try {
    window.localStorage.setItem(storageKey, String(isSwapped));
  } catch {
    // Ignore storage quota or security errors in restricted browser contexts
  }
}

/**
 * Persisted dictionary-level toggle for swapping card translation and original text.
 * Starts as false on SSR/first render and hydrates after mount to avoid hydration mismatches.
 */
export function useVocabularySwapMode(storageKey: string): [boolean, () => void] {
  const [isSwapped, setIsSwapped] = useState(false);

  useEffect(() => {
    setIsSwapped(readVocabularySwapPreference(storageKey));
  }, [storageKey]);

  const toggleSwap = useCallback(() => {
    setIsSwapped((prev) => {
      const next = !prev;
      writeVocabularySwapPreference(storageKey, next);
      return next;
    });
  }, [storageKey]);

  return [isSwapped, toggleSwap];
}
