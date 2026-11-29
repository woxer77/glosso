"use client";

import { ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";

export interface VocabularySwapButtonProps {
  id: string;
  isSwapped: boolean;
  onToggle: () => void;
  variant?: "desktop" | "mobile";
}

/**
 * Dictionary-wide button that toggles between showing original+IPA or translation first on cards.
 */
export function VocabularySwapButton({
  id,
  isSwapped,
  onToggle,
  variant = "desktop",
}: VocabularySwapButtonProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      id={id}
      onClick={onToggle}
      aria-pressed={isSwapped}
      aria-label={t("vocabulary.swapOrderLabel")}
      title={t("vocabulary.swapOrderTitle")}
      className={cn(
        "border flex items-center justify-center transition-colors cursor-pointer shrink-0",
        variant === "mobile"
          ? "xl:hidden min-h-10 min-w-10 px-2.5 rounded-xl"
          : "min-w-7 min-h-7 p-1.5 rounded-lg",
        isSwapped
          ? "border-brand/60 bg-brand/10 text-brand hover:bg-brand/15"
          : "border-border hover:border-brand/50 bg-surface hover:bg-surface-hover text-text-muted hover:text-text"
      )}
    >
      <ArrowUpDown
        className={variant === "mobile" ? "w-4 h-4 shrink-0" : "w-3.5 h-3.5 shrink-0"}
        aria-hidden="true"
      />
    </button>
  );
}
