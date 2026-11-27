"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

const VIEWPORT_PADDING = 8;
const ANCHOR_OFFSET = 8;

export interface VocabularyQuickInfoDialogProps {
  item: HighlightVocabularyItem | null;
  anchorEl: HTMLElement | null;
  onClose: () => void;
}

export function VocabularyQuickInfoDialog({
  item,
  anchorEl,
  onClose,
}: VocabularyQuickInfoDialogProps) {
  const { t } = useTranslation();
  const popoverRef = useRef<HTMLElement>(null);
  const rawId = useId();
  const anchorName = `--vocab-anchor-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const updateFallbackPosition = useCallback(() => {
    const popover = popoverRef.current;
    if (!popover || !anchorEl) return;
    if (typeof CSS !== "undefined" && CSS.supports("position-area: block-start")) {
      return;
    }

    const anchorRect = anchorEl.getBoundingClientRect();
    const cardRect = popover.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let top = anchorRect.top - cardRect.height - ANCHOR_OFFSET;
    if (top < VIEWPORT_PADDING) {
      const belowTop = anchorRect.bottom + ANCHOR_OFFSET;
      if (belowTop + cardRect.height <= viewportHeight - VIEWPORT_PADDING) {
        top = belowTop;
      } else {
        top = Math.max(VIEWPORT_PADDING, viewportHeight - cardRect.height - VIEWPORT_PADDING);
      }
    }

    let left = anchorRect.left;
    if (left + cardRect.width > viewportWidth - VIEWPORT_PADDING) {
      left = viewportWidth - cardRect.width - VIEWPORT_PADDING;
    }
    left = Math.max(VIEWPORT_PADDING, left);

    popover.style.position = "fixed";
    popover.style.inset = "auto";
    popover.style.margin = "0";
    popover.style.top = `${top}px`;
    popover.style.left = `${left}px`;
  }, [anchorEl]);

  useLayoutEffect(() => {
    const popover = popoverRef.current;
    if (!popover) return;

    if (!item || !anchorEl) {
      if (popover.matches(":popover-open")) {
        popover.hidePopover();
      }
      return;
    }

    const supportsAnchor =
      typeof CSS !== "undefined" && CSS.supports("position-area: block-start");

    if (supportsAnchor) {
      anchorEl.style.setProperty("anchor-name", anchorName);
      popover.style.setProperty("position-anchor", anchorName);
      popover.style.removeProperty("top");
      popover.style.removeProperty("left");
      popover.style.removeProperty("position");
      popover.style.removeProperty("inset");
      popover.style.removeProperty("margin");
    }

    if (!popover.matches(":popover-open")) {
      popover.showPopover();
    }

    if (!supportsAnchor) {
      updateFallbackPosition();
    }

    return () => {
      if (supportsAnchor) {
        anchorEl.style.removeProperty("anchor-name");
      }
    };
  }, [item, anchorEl, anchorName, updateFallbackPosition]);

  useEffect(() => {
    if (!item || !anchorEl) return;
    if (typeof CSS !== "undefined" && CSS.supports("position-area: block-start")) {
      return;
    }

    window.addEventListener("scroll", updateFallbackPosition, true);
    window.addEventListener("resize", updateFallbackPosition);
    return () => {
      window.removeEventListener("scroll", updateFallbackPosition, true);
      window.removeEventListener("resize", updateFallbackPosition);
    };
  }, [item, anchorEl, updateFallbackPosition]);

  const handleToggle = (event: React.ToggleEvent<HTMLElement>) => {
    if (event.newState === "closed" && item) {
      onClose();
    }
  };

  const handleCloseClick = () => {
    const popover = popoverRef.current;
    if (popover?.matches(":popover-open")) {
      popover.hidePopover();
    } else {
      onClose();
    }
  };

  const masteryMeta = item ? MASTERY_META[item.mastery] : null;

  return (
    <section
      ref={popoverRef}
      id="vocab-quick-info-dialog"
      popover="auto"
      aria-labelledby="vocab-quick-info-title"
      onToggle={handleToggle}
      className="vocab-quick-info-popover w-72 sm:w-80 max-w-[calc(100vw-1rem)] rounded-xl border border-border bg-surface text-text p-3.5 shadow-xl"
    >
      {item && masteryMeta && (
        <div>
          <div className="flex items-start justify-between gap-2.5 pb-2.5 border-b border-border/80">
            <div className="min-w-0 space-y-1.5">
              <h3
                id="vocab-quick-info-title"
                className="font-heading font-bold text-sm sm:text-base text-text break-words"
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
              onClick={handleCloseClick}
              aria-label={t("common.close")}
              className="shrink-0 h-7 w-7"
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="pt-2.5 space-y-1.5">
            {item.ipa && (
              <p className="font-mono text-xs text-text-dim">{item.ipa}</p>
            )}

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-text-dim mb-0.5">
                {t("vocabulary.translationLabel")}
              </p>
              <p className="text-xs sm:text-sm text-text leading-relaxed">
                {item.translation?.trim()
                  ? item.translation
                  : t("vocabulary.noTranslation")}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
