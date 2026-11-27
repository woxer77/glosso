"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import type { MasteryLevel } from "@/modules/vocabulary";
import {
  resolveTokenHighlights,
  type HighlightVocabularyItem,
} from "../lib/vocabulary-highlight";

const MASTERY_HIGHLIGHT_CLASSES: Record<MasteryLevel, string> = {
  weak: "text-status-weak underline decoration-status-weak/80 underline-offset-4 decoration-2",
  medium: "text-status-medium underline decoration-status-medium/80 underline-offset-4 decoration-2",
  strong: "text-status-strong underline decoration-status-strong/80 underline-offset-4 decoration-2",
};

export interface TokenizedSentenceProps {
  text: string;
  sentenceId?: string;
  className?: string;
  nativeLangLabel?: string;
  speechLang?: string;
  vocabularyItems?: readonly HighlightVocabularyItem[];
  onAddVocabulary?: (item: {
    text: string;
    type: "word" | "expression";
    contextSentence: string;
  }) => void;
}

export interface SentenceToken {
  id: string;
  index: number;
  text: string;
  isWord: boolean;
  isWhitespace: boolean;
}

interface TokenRange {
  start: number;
  end: number;
}

const UNICODE_TOKEN_REGEX =
  /([\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*|[^\p{L}\p{M}\p{N}\s]+|\s+)/gu;
const UNICODE_WORD_TEST =
  /^[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*$/u;

export function parseTokens(text: string): SentenceToken[] {
  if (!text) return [];

  const matches = text.match(UNICODE_TOKEN_REGEX);
  if (!matches) return [];

  return matches.map((match, idx) => ({
    id: `tok-${idx}-${match}`,
    index: idx,
    text: match,
    isWord: UNICODE_WORD_TEST.test(match),
    isWhitespace: /^\s+$/.test(match),
  }));
}

export function buildSelectedExpression(
  tokens: readonly SentenceToken[],
  startIndex: number,
  endIndex: number
): string {
  if (tokens.length === 0) return "";
  const minIdx = Math.max(0, Math.min(startIndex, endIndex));
  const maxIdx = Math.min(tokens.length - 1, Math.max(startIndex, endIndex));

  let firstWord = -1;
  let lastWord = -1;
  for (let i = minIdx; i <= maxIdx; i += 1) {
    if (tokens[i]?.isWord) {
      if (firstWord === -1) firstWord = i;
      lastWord = i;
    }
  }

  if (firstWord === -1 || lastWord === -1) return "";

  return tokens
    .slice(firstWord, lastWord + 1)
    .map((token) => token.text)
    .join("")
    .trim();
}

export function resolveSelectionPayload(
  tokens: readonly SentenceToken[],
  startIndex: number,
  endIndex: number
): { text: string; type: "word" | "expression" } | null {
  const selectedText = buildSelectedExpression(tokens, startIndex, endIndex);
  if (!selectedText) return null;

  const minIdx = Math.max(0, Math.min(startIndex, endIndex));
  const maxIdx = Math.min(tokens.length - 1, Math.max(startIndex, endIndex));

  let wordCount = 0;
  for (let i = minIdx; i <= maxIdx; i += 1) {
    if (tokens[i]?.isWord) {
      wordCount += 1;
    }
  }

  return {
    text: selectedText,
    type: wordCount > 1 ? "expression" : "word",
  };
}

export function TokenizedSentence({
  text,
  sentenceId,
  className,
  vocabularyItems = [],
  onAddVocabulary,
}: TokenizedSentenceProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLParagraphElement>(null);
  const isDraggingRef = useRef(false);
  const dragRangeRef = useRef<TokenRange | null>(null);

  const [dragRange, setDragRange] = useState<TokenRange | null>(null);

  const tokens = useMemo(() => parseTokens(text), [text]);
  const tokenHighlights = useMemo(
    () => resolveTokenHighlights(tokens, vocabularyItems),
    [tokens, vocabularyItems]
  );
  const activeRange = dragRange;

  useEffect(() => {
    const handleWindowMouseUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;

      const currentRange = dragRangeRef.current;
      dragRangeRef.current = null;
      setDragRange(null);

      if (!currentRange) return;

      const payload = resolveSelectionPayload(tokens, currentRange.start, currentRange.end);
      if (!payload) return;

      onAddVocabulary?.({
        text: payload.text,
        type: payload.type,
        contextSentence: text,
      });
    };

    window.addEventListener("mouseup", handleWindowMouseUp);
    return () => window.removeEventListener("mouseup", handleWindowMouseUp);
  }, [tokens, text, onAddVocabulary]);

  const handleTokenMouseDown = (
    token: SentenceToken,
    event: React.MouseEvent<HTMLSpanElement>
  ) => {
    if (event.button !== 0) return;
    event.preventDefault();

    const initialRange: TokenRange = { start: token.index, end: token.index };
    isDraggingRef.current = true;
    dragRangeRef.current = initialRange;
    setDragRange(initialRange);
  };

  const handleTokenMouseEnter = (token: SentenceToken) => {
    if (!isDraggingRef.current || !dragRangeRef.current) return;

    const nextRange: TokenRange = {
      start: dragRangeRef.current.start,
      end: token.index,
    };
    dragRangeRef.current = nextRange;
    setDragRange(nextRange);
  };

  const handleWordKeyDown = (
    token: SentenceToken,
    event: React.KeyboardEvent<HTMLSpanElement>
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onAddVocabulary?.({
        text: token.text,
        type: "word",
        contextSentence: text,
      });
    }
  };

  return (
    <p
      ref={containerRef}
      className={cn(
        "sentence-content text-xs sm:text-sm text-text font-body min-w-0 flex-1 leading-relaxed break-words select-none",
        className
      )}
      data-sentence-id={sentenceId}
    >
      {tokens.map((token) => {
        const highlight = tokenHighlights[token.index] ?? null;

        if (token.isWord) {
          const isSelected =
            activeRange !== null &&
            token.index >= Math.min(activeRange.start, activeRange.end) &&
            token.index <= Math.max(activeRange.start, activeRange.end);

          return (
            <span
              key={token.id}
              role="button"
              tabIndex={0}
              onMouseDown={(e) => handleTokenMouseDown(token, e)}
              onMouseEnter={() => handleTokenMouseEnter(token)}
              onKeyDown={(e) => handleWordKeyDown(token, e)}
              data-word={token.text}
              data-token-index={token.index}
              data-highlight={highlight ?? undefined}
              className={cn(
                "interactive-word cursor-pointer py-0.5 rounded transition-colors select-none",
                isSelected
                  ? "bg-brand/15 text-brand hover:bg-brand/25"
                  : cn(
                      "hover:bg-brand/20 hover:text-brand",
                      highlight && MASTERY_HIGHLIGHT_CLASSES[highlight]
                    )
              )}
              aria-label={t("workspace.selectWordAria", { word: token.text })}
            >
              {token.text}
            </span>
          );
        }

        return (
          <span
            key={token.id}
            onMouseDown={(e) => handleTokenMouseDown(token, e)}
            onMouseEnter={() => handleTokenMouseEnter(token)}
            data-token-index={token.index}
            className={cn(
              "text-text select-none",
              highlight && MASTERY_HIGHLIGHT_CLASSES[highlight]
            )}
          >
            {token.text}
          </span>
        );
      })}
    </p>
  );
}
