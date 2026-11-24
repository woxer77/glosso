"use client";

import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, GripVertical, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCefrBadgeClass } from "../lib/cefr";
import type { VocabularyItem } from "../types/vocabulary";

export interface ExpressionCardProps {
  item: VocabularyItem;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
}

export function ExpressionCard({
  item,
  isExpanded = false,
  onToggleExpand,
  onDelete,
  isDeleting = false,
}: ExpressionCardProps) {
  const [exampleIndex, setExampleIndex] = useState(0);

  const examples = item.examples ?? [];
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

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(item.id);
  };

  return (
    <div
      className="expression-card rounded-xl border border-border/80 bg-surface shadow-xs hover:shadow-sm hover:border-brand/40 transition-all overflow-hidden"
      data-difficulty={item.mastery}
      data-id={item.id}
      data-phrase={item.text}
    >
      <div
        className="accordion-trigger p-3 flex items-start justify-between gap-2.5 cursor-pointer select-none"
        onClick={onToggleExpand}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleExpand?.();
          }
        }}
        aria-expanded={isExpanded}
      >
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <div
            className="card-drag-grip w-5 h-6 -ml-0.5 mt-0.5 rounded flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-hover/80 shrink-0"
            title="Drag to reorder card"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>

          <div className="flex-1 min-w-0 pr-1 flex items-center gap-1.5 flex-wrap">
            <span className="font-heading font-bold text-sm sm:text-base text-text break-words leading-snug">
              {item.text}
            </span>
            {item.cefr && (
              <span
                className={cn(
                  "inline-flex items-center justify-center h-5 px-1.5 text-[10px] font-bold uppercase tracking-wider rounded border shrink-0",
                  getCefrBadgeClass(item.cefr)
                )}
              >
                {item.cefr}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 pt-0.5">
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="delete-expr-btn w-6 h-6 rounded flex items-center justify-center text-text-dim hover:text-status-weak hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-50"
            title="Remove expression"
            aria-label="Remove expression"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <ChevronDown
            className={cn(
              "accordion-chevron w-4 h-4 text-text-muted transition-transform duration-200",
              isExpanded && "rotate-180"
            )}
          />
        </div>
      </div>

      {isExpanded && (
        <div className="accordion-content p-3 pt-2.5 border-t border-border/40 bg-surface space-y-3">
          <p className="text-xs font-semibold text-text leading-snug break-words">
            {item.translation}
          </p>

          <div className="divider-line h-px bg-border/40 w-full" />

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-text-muted">Examples</span>

              {hasExamples && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevExample}
                    disabled={safeIndex === 0}
                    className="example-prev-btn w-5 h-5 rounded hover:bg-surface-hover text-text-dim hover:text-text flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Previous example"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <span className="example-counter text-xs font-mono text-text-dim min-w-[36px] text-center">
                    {safeIndex + 1} of {examples.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextExample}
                    disabled={safeIndex >= examples.length - 1}
                    className="example-next-btn w-5 h-5 rounded hover:bg-surface-hover text-text-dim hover:text-text flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    aria-label="Next example"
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
              <p className="text-xs text-text-dim italic">No context examples available.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
