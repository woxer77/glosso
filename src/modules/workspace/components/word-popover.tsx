"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Volume2, X } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/modules/i18n";
import { useClientPreferences } from "@/modules/settings";
import type { WordPopoverItemData, WordPopoverTargetRect } from "../types/popover";
import {
  ESTIMATED_HEIGHT_PX,
  POPOVER_WIDTH_PX,
} from "../constants/popover";
import { calculatePopoverPosition } from "../lib/popover-position";

export type { WordPopoverItemData, WordPopoverTargetRect } from "../types/popover";

export interface WordPopoverProps {
  isOpen: boolean;
  text: string;
  type: "word" | "expression";
  contextSentence: string;
  targetRect: WordPopoverTargetRect | null;
  translation?: string;
  ipa?: string;
  pos?: string;
  nativeLangLabel?: string;
  speechLang?: string;
  onClose: () => void;
  onAdd?: (item: WordPopoverItemData) => void;
}

export function WordPopover({
  isOpen,
  text,
  type,
  contextSentence,
  targetRect,
  translation,
  ipa,
  pos,
  nativeLangLabel = "Translation",
  speechLang = "en-US",
  onClose,
  onAdd,
}: WordPopoverProps) {
  const { t } = useTranslation();
  const popoverRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);
  const { showIpa } = useClientPreferences();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Update layout coordinates whenever the popover opens, mounts, or target bounding box changes
  useLayoutEffect(() => {
    if (!isOpen || !mounted || !targetRect || !popoverRef.current) return;

    const width = popoverRef.current.offsetWidth || POPOVER_WIDTH_PX;
    const height = popoverRef.current.offsetHeight || ESTIMATED_HEIGHT_PX;
    const nextCoords = calculatePopoverPosition(targetRect, width, height);

    setCoords(nextCoords);
  }, [targetRect, mounted, isOpen]);

  // Handle external clicks and hotkeys
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const handleScrollOrResize = () => {
      // Dismiss popover on viewport shifts to prevent floating detached anchors
      onClose();
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [isOpen, onClose]);

  const handleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error(t("popover.speechNotSupported"));
      return;
    }

    // Cancel previously active speech to prevent queued playback lag
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang;
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  const handleAdd = () => {
    if (onAdd) {
      onAdd({ text, type, contextSentence });
    } else {
      const categoryName = type === "word" ? t("vocabulary.words") : t("vocabulary.expressions");
      toast.success(t("popover.addedToCategory", { text, category: categoryName }));
    }
    onClose();
  };

  if (!isOpen || !mounted || !targetRect) return null;

  const badgeText =
    type === "word" ? pos || t("popover.wordBadge") : t("popover.expressionBadge");
  const defaultTranslationHint =
    type === "word" ? t("popover.defaultWordHint") : t("popover.defaultExpressionHint");

  return createPortal(
    <div
      ref={popoverRef}
      id="word-translation-popover"
      role="dialog"
      aria-label={t("popover.title")}
      tabIndex={-1}
      style={{
        position: "fixed",
        top: `${coords.top}px`,
        left: `${coords.left}px`,
      }}
      className="z-50 w-72 rounded-2xl border border-brand/40 bg-surface shadow-2xl p-3.5 text-xs animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-2 pb-2 mb-2 border-b border-border/70">
        <div className="min-w-0 pr-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4
              id="popover-word-title"
              className="font-heading font-extrabold text-base text-text break-words line-clamp-2"
            >
              {text}
            </h4>
            <span
              id="popover-word-pos"
              className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-brand/10 text-brand uppercase shrink-0"
            >
              {badgeText}
            </span>
          </div>
          {showIpa && ipa && type === "word" && (
            <p id="popover-word-ipa" className="font-mono text-xs text-text-dim mt-0.5">
              {ipa}
            </p>
          )}
        </div>

        <button
          type="button"
          id="close-word-popover-btn"
          onClick={onClose}
          className="w-6 h-6 rounded-lg text-text-dim hover:text-text hover:bg-surface-hover flex items-center justify-center transition-colors cursor-pointer shrink-0"
          aria-label={t("popover.close")}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-2 mb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-text-dim">
            {nativeLangLabel}
          </span>
          <p id="popover-word-trans" className="text-xs font-semibold text-text mt-0.5">
            {translation || defaultTranslationHint}
          </p>
        </div>

        <div className="bg-surface-subtle rounded-lg p-2 border border-border/60">
          <span className="text-xs font-medium text-text-dim block mb-0.5">
            {t("popover.detectedInSentence")}
          </span>
          <p className="text-xs text-text-muted italic leading-snug line-clamp-3">
            &ldquo;{contextSentence}&rdquo;
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          id="popover-add-vocabulary-btn"
          onClick={handleAdd}
          className="flex-1 py-1.5 px-3 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg font-heading font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t("popover.addToVocabulary")}</span>
        </button>

        <button
          type="button"
          id="popover-speak-btn"
          onClick={handleSpeak}
          className="w-8 h-8 rounded-lg border border-border hover:border-brand/40 bg-surface hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title={t("popover.listenPronunciation")}
          aria-label={t("popover.listenPronunciation")}
        >
          <Volume2 className="w-4 h-4" />
        </button>
      </div>
    </div>,
    document.body
  );
}
