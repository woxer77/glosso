"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBackdropClose } from "@/hooks/use-backdrop-close";
import { cn } from "@/lib/utils";
import { useTranslation, type TranslationKey } from "@/modules/i18n";
import { getCefrBadgeClass, type MasteryLevel } from "@/modules/vocabulary";
import type { HighlightVocabularyItem } from "../lib/vocabulary-highlight";

const MASTERY_META: Record<
  MasteryLevel,
  { labelKey: TranslationKey; badgeClass: string }
> = {
  weak: {
    labelKey: "vocabulary.weak",
    badgeClass: "bg-status-weak/15 text-status-weak border-status-weak/35",
  },
  medium: {
    labelKey: "vocabulary.medium",
    badgeClass: "bg-status-medium/15 text-status-medium border-status-medium/35",
  },
  strong: {
    labelKey: "vocabulary.strong",
    badgeClass: "bg-status-strong/15 text-status-strong border-status-strong/35",
  },
};

export interface VocabularyQuickInfoDialogProps {
  item: HighlightVocabularyItem | null;
  onClose: () => void;
}

export function VocabularyQuickInfoDialog({
  item,
  onClose,
}: VocabularyQuickInfoDialogProps) {
  const { t } = useTranslation();
  const backdropProps = useBackdropClose(onClose);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const masteryMeta = MASTERY_META[item.mastery];

  const dialogContent = (
    <div
      id="vocab-quick-info-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vocab-quick-info-title"
      {...backdropProps}
    >
      <div className="relative w-full max-w-sm rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/80">
          <div className="min-w-0 space-y-1.5">
            <h3
              id="vocab-quick-info-title"
              className="font-heading font-bold text-base text-text break-words"
            >
              {item.text}
            </h3>

            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="default"
                className="uppercase tracking-wider text-[10px]"
              >
                {t(
                  item.type === "expression"
                    ? "popover.expressionBadge"
                    : "popover.wordBadge"
                )}
              </Badge>

              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border",
                  masteryMeta.badgeClass
                )}
              >
                {t(masteryMeta.labelKey)}
              </span>

              {item.cefr && (
                <span
                  className={cn(
                    "inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold border",
                    getCefrBadgeClass(item.cefr)
                  )}
                >
                  {item.cefr}
                </span>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label={t("common.close")}
            className="shrink-0 h-8 w-8"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="pt-3 space-y-2">
          {item.ipa && (
            <p className="font-mono text-xs text-text-dim">{item.ipa}</p>
          )}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-dim mb-1">
              {t("vocabulary.translationLabel")}
            </p>
            <p className="text-sm text-text leading-relaxed">
              {item.translation?.trim() ? item.translation : t("vocabulary.noTranslation")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return dialogContent;
  }

  if (!mounted) return null;

  return createPortal(dialogContent, document.body);
}
