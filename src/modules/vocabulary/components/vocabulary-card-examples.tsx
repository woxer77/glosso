"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "@/modules/i18n";
import type { ContextExample } from "../types/vocabulary";

interface VocabularyCardExamplesProps {
  examples: ContextExample[];
}

export function VocabularyCardExamples({ examples }: VocabularyCardExamplesProps) {
  const { t } = useTranslation();
  const [exampleIndex, setExampleIndex] = useState(0);

  const hasExamples = examples.length > 0;
  // Keep example pointer safely clamped within bounds if examples list shifts
  const safeIndex = Math.min(exampleIndex, Math.max(0, examples.length - 1));
  const currentExample = hasExamples ? examples[safeIndex] : null;

  const handlePrevExample = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExampleIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextExample = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExampleIndex((prev) => Math.min(examples.length - 1, prev + 1));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-text-muted">{t("vocabulary.examples")}</span>

        {hasExamples && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevExample}
              disabled={safeIndex === 0}
              className="example-prev-btn w-5 h-5 rounded hover:bg-surface-hover text-text-dim hover:text-text flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              aria-label={t("vocabulary.previousExample")}
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <span className="example-counter text-xs font-mono text-text-dim min-w-[36px] text-center">
              {t("vocabulary.exampleCounter", { current: safeIndex + 1, total: examples.length })}
            </span>
            <button
              type="button"
              onClick={handleNextExample}
              disabled={safeIndex >= examples.length - 1}
              className="example-next-btn w-5 h-5 rounded hover:bg-surface-hover text-text-dim hover:text-text flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              aria-label={t("vocabulary.nextExample")}
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {currentExample ? (
        <div className="space-y-1">
          <blockquote className="word-example-quote example-quote-text text-xs italic leading-relaxed border-l-2 border-brand bg-brand/5 pl-3 py-1.5 rounded-r-lg text-text transition-all">
            &ldquo;{currentExample.en}&rdquo;
          </blockquote>
          {currentExample.ru && (
            <p className="text-[11px] text-text-muted pl-3">{currentExample.ru}</p>
          )}
        </div>
      ) : (
        <p className="text-xs text-text-dim italic">{t("vocabulary.noExamples")}</p>
      )}
    </div>
  );
}
