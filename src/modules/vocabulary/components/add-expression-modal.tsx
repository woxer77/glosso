"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBackdropClose } from "@/hooks/use-backdrop-close";
import { cn } from "@/lib/utils";
import { useTranslation, type TranslationKey } from "@/modules/i18n";
import { CEFR_LEVELS, getCefrBadgeClass } from "../lib/cefr";
import type { MasteryLevel, VocabularyModalInitialValues } from "../types/vocabulary";

const MASTERY_OPTIONS: ReadonlyArray<{
  value: MasteryLevel;
  labelKey: TranslationKey;
  activeClass: string;
}> = [
  {
    value: "weak",
    labelKey: "vocabulary.weak",
    activeClass: "bg-status-weak/20 text-status-weak border border-status-weak/50 shadow-xs scale-[1.02]",
  },
  {
    value: "medium",
    labelKey: "vocabulary.medium",
    activeClass: "bg-status-medium/20 text-status-medium border border-status-medium/50 shadow-xs scale-[1.02]",
  },
  {
    value: "strong",
    labelKey: "vocabulary.strong",
    activeClass: "bg-status-strong/20 text-status-strong border border-status-strong/50 shadow-xs scale-[1.02]",
  },
];

export interface AddExpressionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (data: {
    text: string;
    translation?: string;
    contextSentence?: string;
    cefr?: string;
    mastery?: MasteryLevel;
  }) => Promise<void> | void;
  isSubmitting?: boolean;
  initialValues?: VocabularyModalInitialValues | null;
}

export function AddExpressionModal({
  isOpen,
  onClose,
  onAdd,
  isSubmitting = false,
  initialValues,
}: AddExpressionModalProps) {
  const { t } = useTranslation();
  const backdropProps = useBackdropClose(onClose, { disabled: isSubmitting });
  const [phrase, setPhrase] = useState("");
  const [translation, setTranslation] = useState("");
  const [example, setExample] = useState("");
  const [cefr, setCefr] = useState<string | undefined>(undefined);
  const [mastery, setMastery] = useState<MasteryLevel | undefined>(undefined);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Focus expression input after portal mounts and modal opens
  useEffect(() => {
    if (!isOpen || !mounted) return;

    const frameId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => cancelAnimationFrame(frameId);
  }, [isOpen, mounted]);

  // Sync prefilled values on open and reset inputs when modal closes
  useEffect(() => {
    if (isOpen) {
      if (initialValues) {
        setPhrase(initialValues.text ?? "");
        setTranslation("");
        setExample(initialValues.contextSentence ?? "");
        setCefr(undefined);
        setMastery(initialValues.mastery);
      }
      return;
    }

    setPhrase("");
    setTranslation("");
    setExample("");
    setCefr(undefined);
    setMastery(undefined);
  }, [isOpen, initialValues]);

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

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPhrase = phrase.trim();
    if (!trimmedPhrase) return;

    await onAdd({
      text: trimmedPhrase,
      translation: translation.trim() || undefined,
      contextSentence: example.trim() || undefined,
      ...(cefr ? { cefr } : {}),
      ...(mastery ? { mastery } : {}),
    });
  };

  const modalContent = (
    <div
      id="add-expression-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs select-none md:select-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-expr-title"
      {...backdropProps}
    >
      <div className="relative w-full max-w-md rounded-3xl border border-border bg-surface p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-border">
          <h3
            id="add-expr-title"
            className="font-heading font-bold text-base sm:text-lg text-text tracking-tight"
          >
            {t("vocabulary.modalAddExpressionTitle")}
          </h3>
          <Button
            type="button"
            id="close-add-expr-btn"
            variant="outline"
            size="icon"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t("common.close")}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <form id="add-expression-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="expr-input"
              className="block text-xs font-semibold text-text mb-1.5"
            >
              {t("vocabulary.expressionLabel")} <span className="text-status-weak">*</span>
            </label>
            <input
              ref={inputRef}
              type="text"
              id="expr-input"
              autoFocus
              required
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
              disabled={isSubmitting}
              placeholder={t("vocabulary.expressionPlaceholder")}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:border-brand disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="new-expr-trans"
              className="block text-xs font-semibold text-text mb-1.5"
            >
              {t("vocabulary.translationLabel")}
            </label>
            <input
              type="text"
              id="new-expr-trans"
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              disabled={isSubmitting}
              placeholder={t("vocabulary.expressionTranslationPlaceholder")}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:border-brand disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="new-expr-example"
              className="block text-xs font-semibold text-text mb-1.5"
            >
              {t("vocabulary.contextExampleLabel")}
            </label>
            <input
              type="text"
              id="new-expr-example"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              disabled={isSubmitting}
              placeholder={t("vocabulary.expressionExamplePlaceholder")}
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:border-brand disabled:opacity-50"
            />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-text mb-1.5">
                {t("vocabulary.cefrLabel")}
              </label>
              <div className="grid grid-cols-6 gap-1.5 p-1 rounded-xl bg-bg border border-border/80">
                {CEFR_LEVELS.map((lvl) => {
                  const isSelected = cefr === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      data-cefr={lvl}
                      aria-pressed={isSelected}
                      onClick={() => setCefr((prev) => (prev === lvl ? undefined : lvl))}
                      disabled={isSubmitting}
                      className={cn(
                        "py-2 px-1.5 rounded-lg text-xs font-bold border transition-all text-center cursor-pointer disabled:opacity-50",
                        isSelected
                          ? cn(getCefrBadgeClass(lvl), "scale-[1.03] shadow-xs")
                          : "border-transparent text-text-muted hover:text-text hover:bg-surface-hover"
                      )}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text mb-1.5">
                {t("vocabulary.proficiencyLabel")}
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-bg border border-border/80">
                {MASTERY_OPTIONS.map((option) => {
                  const isSelected = mastery === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      data-mastery={option.value}
                      aria-pressed={isSelected}
                      onClick={() =>
                        setMastery((prev) => (prev === option.value ? undefined : option.value))
                      }
                      disabled={isSubmitting}
                      className={cn(
                        "py-2 px-2 rounded-lg text-xs font-bold transition-all text-center cursor-pointer disabled:opacity-50",
                        isSelected
                          ? option.activeClass
                          : "text-text-muted hover:text-text hover:bg-surface-hover border border-transparent"
                      )}
                    >
                      {t(option.labelKey)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3.5 border-t border-border mt-5">
            <Button
              type="button"
              id="cancel-add-expr-btn"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !phrase.trim()}
              isLoading={isSubmitting}
            >
              {t("vocabulary.saveExpression")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return modalContent;
  }

  if (!mounted) return null;

  return createPortal(modalContent, document.body);
}
