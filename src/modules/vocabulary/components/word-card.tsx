"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  GripVertical,
  Trash2,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getCefrBadgeClass } from "../lib/cefr";
import type { MasteryLevel, VocabularyItem } from "../types/vocabulary";

export interface WordCardProps {
  item: VocabularyItem;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
  onUpdateMastery?: (id: string, mastery: MasteryLevel) => void;
  isUpdatingMastery?: boolean;
}

export function WordCard({
  item,
  isExpanded = false,
  onToggleExpand,
  onDelete,
  isDeleting = false,
  onUpdateMastery,
  isUpdatingMastery = false,
}: WordCardProps) {
  const [exampleIndex, setExampleIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const examples = item.examples ?? [];
  const hasExamples = examples.length > 0;
  // Keep example pointer safely clamped within bounds if examples list shifts
  const safeIndex = Math.min(exampleIndex, Math.max(0, examples.length - 1));
  const currentExample = hasExamples ? examples[safeIndex] : null;

  const translations = useMemo(() => {
    if (!item.translation) return [];
    return item.translation
      .split(/[,;\n]+/)
      .map((t) => t.trim())
      .filter(Boolean);
  }, [item.translation]);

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

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(item.text);
        setCopied(true);
        toast.success(`Copied "${item.text}" to clipboard`);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        toast.error("Failed to copy word");
      }
    }
  };

  return (
    <div
      className="word-card rounded-xl border border-border/80 bg-surface shadow-xs hover:shadow-sm hover:border-brand/40 transition-all overflow-hidden group"
      data-difficulty={item.mastery}
      data-id={item.id}
      data-word={item.text}
      data-translation={item.translation}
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

          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-2 flex-wrap">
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
            {item.ipa && (
              <div className="mt-0.5">
                <span className="font-mono text-xs text-text-dim break-words">
                  {item.ipa.startsWith("/") || item.ipa.startsWith("[")
                    ? item.ipa
                    : `[${item.ipa}]`}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 pt-0.5">
          <button
            type="button"
            onClick={handleSpeak}
            className="w-6 h-6 rounded flex items-center justify-center text-text-dim hover:text-brand hover:bg-surface-hover transition-colors cursor-pointer"
            title="Pronounce word"
            aria-label="Pronounce word"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="w-6 h-6 rounded flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
            title={copied ? "Copied!" : "Copy word"}
            aria-label="Copy word"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-status-strong" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="delete-word-btn w-6 h-6 rounded flex items-center justify-center text-text-dim hover:text-status-weak hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-50"
            title="Delete word"
            aria-label="Delete word"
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
          {translations.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {translations.map((trans, i) => (
                <span
                  key={i}
                  className="inline-flex items-center text-xs font-semibold text-text leading-snug px-2 py-0.5 rounded-md bg-surface-subtle border border-border/60"
                >
                  {trans}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs font-semibold text-text leading-snug break-words">
              {item.translation || "No translation"}
            </p>
          )}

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

          {onUpdateMastery && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40">
              <span className="text-[11px] font-medium text-text-muted">Mastery</span>
              <div className="flex items-center gap-1">
                {(["weak", "medium", "strong"] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    disabled={isUpdatingMastery}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (item.mastery !== level) {
                        onUpdateMastery(item.id, level);
                      }
                    }}
                    className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-bold capitalize transition-all cursor-pointer border",
                      item.mastery === level
                        ? level === "weak"
                          ? "bg-status-weak/20 text-status-weak border-status-weak/50 shadow-xs"
                          : level === "medium"
                          ? "bg-status-medium/20 text-status-medium border-status-medium/50 shadow-xs"
                          : "bg-status-strong/20 text-status-strong border-status-strong/50 shadow-xs"
                        : "text-text-dim hover:text-text border-transparent hover:bg-surface-hover"
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
