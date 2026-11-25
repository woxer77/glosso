"use client";

import React, { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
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

interface SentenceToken {
  id: string;
  index: number;
  text: string;
  isWord: boolean;
  isWhitespace: boolean;
}

interface ActivePopoverState {
  text: string;
  type: "word" | "expression";
  targetRect: WordPopoverTargetRect;
}

function parseTokens(text: string): SentenceToken[] {
  if (!text) return [];

  // Match words with possible contractions or hyphens, or individual punctuation/whitespace blocks
  const tokenRegex = /([a-zA-Z0-9]+(?:['’][a-zA-Z0-9]+)*(?:-[a-zA-Z0-9]+)*|[^a-zA-Z0-9\s]+|\s+)/g;
  const matches = text.match(tokenRegex);
  if (!matches) return [];

  const wordPattern = /^[a-zA-Z0-9]+(?:['’][a-zA-Z0-9]+)*(?:-[a-zA-Z0-9]+)*$/;

  return matches.map((match, idx) => ({
    id: `tok-${idx}-${match}`,
    index: idx,
    text: match,
    isWord: wordPattern.test(match),
    isWhitespace: /^\s+$/.test(match),
  }));
}

export function TokenizedSentence({
  text,
  sentenceId,
  className,
  nativeLangLabel,
  speechLang,
  onAddVocabulary,
}: TokenizedSentenceProps) {
  const containerRef = useRef<HTMLParagraphElement>(null);
  const [activeTokenIndex, setActiveTokenIndex] = useState<number | null>(null);
  const [popoverState, setPopoverState] = useState<ActivePopoverState | null>(null);

  const tokens = useMemo(() => parseTokens(text), [text]);

  const handleClosePopover = () => {
    setPopoverState(null);
    setActiveTokenIndex(null);
  };

  const handleWordClick = (token: SentenceToken, event: React.MouseEvent<HTMLSpanElement>) => {
    // Prevent word click if user completed a mouse drag text selection
    const currentSelection = window.getSelection();
    if (
      currentSelection &&
      !currentSelection.isCollapsed &&
      currentSelection.toString().trim().length > 0
    ) {
      return;
    }

    event.stopPropagation();
    const targetRect = event.currentTarget.getBoundingClientRect();
    const cleanWord = token.text.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "").trim();
    if (!cleanWord) return;

    setActiveTokenIndex(token.index);
    setPopoverState({
      text: cleanWord,
      type: "word",
      targetRect,
    });
  };

  const handleWordKeyDown = (
    token: SentenceToken,
    event: React.KeyboardEvent<HTMLSpanElement>
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const targetRect = event.currentTarget.getBoundingClientRect();
      const cleanWord = token.text.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "").trim();
      if (!cleanWord) return;

      setActiveTokenIndex(token.index);
      setPopoverState({
        text: cleanWord,
        type: "word",
        targetRect,
      });
    }
  };

  const handleMouseUp = () => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const rawSelected = selection.toString();
    const trimmed = rawSelected.trim();
    if (!trimmed) return;

    // Verify the selection was made inside this specific sentence
    const { anchorNode, focusNode } = selection;
    if (
      !containerRef.current ||
      !anchorNode ||
      !focusNode ||
      !containerRef.current.contains(anchorNode) ||
      !containerRef.current.contains(focusNode)
    ) {
      return;
    }

    const cleanPhrase = trimmed.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "").trim();
    if (!cleanPhrase) return;

    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const targetRect = range.getBoundingClientRect();
      if (targetRect.width > 0 || targetRect.height > 0) {
        setActiveTokenIndex(null);
        setPopoverState({
          text: cleanPhrase,
          type: "expression",
          targetRect,
        });
      }
    }
  };

  return (
    <>
      <p
        ref={containerRef}
        onMouseUp={handleMouseUp}
        className={cn(
          "sentence-content text-xs sm:text-sm text-text font-body truncate flex items-center gap-0.5 min-w-0 select-text",
          className
        )}
        data-sentence-id={sentenceId}
      >
        {tokens.map((token) => {
          if (token.isWord) {
            const isSelected = activeTokenIndex === token.index;
            return (
              <span
                key={token.id}
                role="button"
                tabIndex={0}
                onClick={(e) => handleWordClick(token, e)}
                onKeyDown={(e) => handleWordKeyDown(token, e)}
                data-word={token.text}
                className={cn(
                  "interactive-word cursor-pointer px-1 py-0.5 rounded transition-colors shrink-0 select-text",
                  isSelected
                    ? "bg-brand/15 text-brand font-semibold hover:bg-brand/25"
                    : "hover:bg-brand/20 hover:text-brand"
                )}
                aria-label={`Select word ${token.text}`}
              >
                {token.text}
              </span>
            );
          }

          if (token.isWhitespace) {
            // Render text node without element wrapper so flexbox ignores layout spacing while preserving copy/selection
            return <React.Fragment key={token.id}>{" "}</React.Fragment>;
          }

          return (
            <span key={token.id} className="shrink-0 text-text select-text">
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
