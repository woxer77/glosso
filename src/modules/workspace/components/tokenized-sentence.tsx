"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import { WordPopover, type WordPopoverTargetRect } from "./word-popover";

export interface TokenizedSentenceProps {
  text: string;
  sentenceId?: string;
  className?: string;
  nativeLangLabel?: string;
  speechLang?: string;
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

interface ActivePopoverState {
  text: string;
  type: "word" | "expression";
  targetRect: WordPopoverTargetRect;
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

function getSentenceCardRect(container: HTMLElement | null): WordPopoverTargetRect | null {
  if (!container) return null;
  const card = container.closest(".sentence-card") ?? container;
  return card.getBoundingClientRect();
}

export function TokenizedSentence({
  text,
  sentenceId,
  className,
  nativeLangLabel,
  speechLang,
  onAddVocabulary,
}: TokenizedSentenceProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLParagraphElement>(null);
  const isDraggingRef = useRef(false);
  const dragRangeRef = useRef<TokenRange | null>(null);

  const [dragRange, setDragRange] = useState<TokenRange | null>(null);
  const [selectedRange, setSelectedRange] = useState<TokenRange | null>(null);
  const [popoverState, setPopoverState] = useState<ActivePopoverState | null>(null);

  const tokens = useMemo(() => parseTokens(text), [text]);
  const activeRange = dragRange ?? selectedRange;

  const handleClosePopover = () => {
    setPopoverState(null);
    setSelectedRange(null);
  };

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

      const targetRect = getSentenceCardRect(containerRef.current);
      if (!targetRect) return;

      setSelectedRange(currentRange);
      setPopoverState({
        text: payload.text,
        type: payload.type,
        targetRect,
      });
    };

    window.addEventListener("mouseup", handleWindowMouseUp);
    return () => window.removeEventListener("mouseup", handleWindowMouseUp);
  }, [tokens]);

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
      const targetRect = getSentenceCardRect(containerRef.current);
      if (!targetRect) return;

      const range: TokenRange = { start: token.index, end: token.index };
      setSelectedRange(range);
      setPopoverState({
        text: token.text,
        type: "word",
        targetRect,
      });
    }
  };

  return (
    <>
      <p
        ref={containerRef}
        className={cn(
          "sentence-content text-xs sm:text-sm text-text font-body min-w-0 flex-1 leading-relaxed break-words select-none",
          className
        )}
        data-sentence-id={sentenceId}
      >
        {tokens.map((token) => {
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
                className={cn(
                  "interactive-word cursor-pointer py-0.5 rounded transition-colors select-none",
                  isSelected
                    ? "bg-brand/15 text-brand font-semibold hover:bg-brand/25"
                    : "hover:bg-brand/20 hover:text-brand"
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
              className="text-text select-none"
            >
              {token.text}
            </span>
          );
        })}
      </p>

      {popoverState && (
        <WordPopover
          isOpen={Boolean(popoverState)}
          text={popoverState.text}
          type={popoverState.type}
          contextSentence={text}
          targetRect={popoverState.targetRect}
          nativeLangLabel={nativeLangLabel}
          speechLang={speechLang}
          onClose={handleClosePopover}
          onAdd={onAddVocabulary}
        />
      )}
    </>
  );
}
