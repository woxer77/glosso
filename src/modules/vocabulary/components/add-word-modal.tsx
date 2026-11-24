"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CEFR_LEVELS, getCefrBadgeClass } from "../lib/cefr";
import type { MasteryLevel } from "../types/vocabulary";

export interface AddWordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (data: {
    text: string;
    translation?: string;
    contextSentence?: string;
    cefr?: string;
    mastery: MasteryLevel;
  }) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function AddWordModal({
  isOpen,
  onClose,
  onAdd,
  isSubmitting = false,
}: AddWordModalProps) {
  const [word, setWord] = useState("");
  const [translation, setTranslation] = useState("");
  const [example, setExample] = useState("");
  const [cefr, setCefr] = useState<string>("B2");
  const [mastery, setMastery] = useState<MasteryLevel>("weak");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset inputs when modal opens or closes
  useEffect(() => {
    if (!isOpen) {
      setWord("");
      setTranslation("");
      setExample("");
      setCefr("B2");
      setMastery("weak");
    }
  }, [isOpen]);

  // Handle Escape key to dismiss dialog
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !mounted) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedWord = word.trim();
    if (!trimmedWord) return;

    await onAdd({
      text: trimmedWord,
      translation: translation.trim() || undefined,
      contextSentence: example.trim() || undefined,
      cefr,
      mastery,
    });
  };

  return createPortal(
    <div
      id="add-word-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs select-none md:select-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-word-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-md rounded-3xl border border-border bg-surface p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-border">
          <h3
            id="add-word-title"
            className="font-heading font-bold text-base sm:text-lg text-text tracking-tight"
          >
            Add New Word
          </h3>
          <button
            type="button"
            id="close-add-word-btn"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-hover active:scale-95 text-text-muted hover:text-text flex items-center justify-center transition-all cursor-pointer disabled:opacity-50"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form id="add-word-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="new-word-term"
              className="block text-xs font-semibold text-text mb-1.5"
            >
              Word <span className="text-status-weak">*</span>
            </label>
            <input
              type="text"
              id="new-word-term"
              required
              value={word}
              onChange={(e) => setWord(e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. Ephemeral"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:border-brand disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="new-word-trans"
              className="block text-xs font-semibold text-text mb-1.5"
            >
              Translation
            </label>
            <input
              type="text"
              id="new-word-trans"
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. lasting for a very short time, fleeting"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:border-brand disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="new-word-example"
              className="block text-xs font-semibold text-text mb-1.5"
            >
              Context Example
            </label>
            <input
              type="text"
              id="new-word-example"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. Social media fame is often ephemeral."
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:border-brand disabled:opacity-50"
            />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-text mb-1.5">
                CEFR Difficulty Level
              </label>
              <div className="grid grid-cols-6 gap-1.5 p-1 rounded-xl bg-bg border border-border/80">
                {CEFR_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setCefr(lvl)}
                    disabled={isSubmitting}
                    className={cn(
                      "py-2 px-1.5 rounded-lg text-xs font-bold border transition-all text-center cursor-pointer disabled:opacity-50",
                      cefr === lvl
                        ? cn(getCefrBadgeClass(lvl), "scale-[1.03] shadow-xs")
                        : "border-transparent text-text-muted hover:text-text hover:bg-surface-hover"
                    )}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text mb-1.5">
                Proficiency Stage
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-bg border border-border/80">
                <button
                  type="button"
                  onClick={() => setMastery("weak")}
                  disabled={isSubmitting}
                  className={cn(
                    "py-2 px-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer disabled:opacity-50",
                    mastery === "weak"
                      ? "bg-status-weak/20 text-status-weak border border-status-weak/50 shadow-xs scale-[1.02]"
                      : "text-text-muted hover:text-text hover:bg-surface-hover border border-transparent"
                  )}
                >
                  Weak
                </button>
                <button
                  type="button"
                  onClick={() => setMastery("medium")}
                  disabled={isSubmitting}
                  className={cn(
                    "py-2 px-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer disabled:opacity-50",
                    mastery === "medium"
                      ? "bg-status-medium/20 text-status-medium border border-status-medium/50 shadow-xs scale-[1.02]"
                      : "text-text-muted hover:text-text hover:bg-surface-hover border border-transparent"
                  )}
                >
                  Medium
                </button>
                <button
                  type="button"
                  onClick={() => setMastery("strong")}
                  disabled={isSubmitting}
                  className={cn(
                    "py-2 px-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer disabled:opacity-50",
                    mastery === "strong"
                      ? "bg-status-strong/20 text-status-strong border border-status-strong/50 shadow-xs scale-[1.02]"
                      : "text-text-muted hover:text-text hover:bg-surface-hover border border-transparent"
                  )}
                >
                  Strong
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3.5 border-t border-border mt-5">
            <button
              type="button"
              id="cancel-add-word-btn"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover active:scale-[0.98] text-text text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !word.trim()}
              className="h-10 px-5 py-2 rounded-xl bg-brand hover:bg-brand-hover active:scale-[0.98] text-brand-fg text-sm font-heading font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Word</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
