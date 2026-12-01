"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { QueryClientContext, type QueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Copy, GripVertical, Loader2, Trash2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import {
  CLIENT_PREFERENCES_EVENT,
  DEFAULT_TARGET_LANG,
  useClientPreferences,
} from "@/modules/settings";
import { playVocabularyAudio, readStoredTargetLang } from "../lib/audio-player";
import { getCefrBadgeClass } from "../lib/cefr";
import type { TranslationRatingItem, VocabularyItem } from "../types/vocabulary";
import type { DragHandleAttributes } from "./dnd/draggable-card";
import { VocabularyCardExamples } from "./vocabulary-card-examples";

const COPY_FEEDBACK_DURATION_MS = 1800;

function readTargetLangFromQueryCache(queryClient: QueryClient | undefined): string | null {
  const cached = queryClient?.getQueryData<{
    targetLang?: string;
    settings?: { targetLang?: string };
  }>(["user-settings"]);
  return (cached?.targetLang ?? cached?.settings?.targetLang)?.trim() || null;
}

interface VocabularyCardProps {
  item: VocabularyItem;
  isExpanded?: boolean;
  isSwapped?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
  variant: "word" | "expression";
  dragHandleProps?: DragHandleAttributes;
  targetLang?: string;
}

export function VocabularyCard({
  item,
  isExpanded = false,
  isSwapped = false,
  onToggleExpand,
  onDelete,
  isDeleting = false,
  variant,
  dragHandleProps,
  targetLang: propTargetLang,
}: VocabularyCardProps) {
  const isWord = variant === "word";
  const { t } = useTranslation();
  const { showIpa } = useClientPreferences();
  const queryClient = useContext(QueryClientContext);
  const [isCopied, setIsCopied] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"" | "copied" | "failed">("");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioStatus, setAudioStatus] = useState<"" | "failed">("");
  const [resolvedTargetLang, setResolvedTargetLang] = useState<string>(DEFAULT_TARGET_LANG);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preferStorageLangRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const syncTargetLang = () => {
      const cacheLang = readTargetLangFromQueryCache(queryClient);
      const storageLang = readStoredTargetLang();
      const next = preferStorageLangRef.current
        ? storageLang ?? cacheLang ?? DEFAULT_TARGET_LANG
        : cacheLang ?? storageLang ?? DEFAULT_TARGET_LANG;
      setResolvedTargetLang(next);
    };

    syncTargetLang();

    const handlePreferenceChange = () => {
      preferStorageLangRef.current = true;
      syncTargetLang();
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === "glosso_target_lang") {
        preferStorageLangRef.current = true;
        syncTargetLang();
      }
    };

    window.addEventListener(CLIENT_PREFERENCES_EVENT, handlePreferenceChange);
    window.addEventListener("storage", handleStorage);

    const unsubscribeCache = queryClient?.getQueryCache().subscribe((event) => {
      if (event.query.queryKey[0] === "user-settings") {
        preferStorageLangRef.current = false;
        syncTargetLang();
      }
    });

    return () => {
      window.removeEventListener(CLIENT_PREFERENCES_EVENT, handlePreferenceChange);
      window.removeEventListener("storage", handleStorage);
      unsubscribeCache?.();
    };
  }, [queryClient]);

  const translationScoreMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!Array.isArray(item.translationDetails)) return map;

    for (const detail of item.translationDetails) {
      if (detail?.text && typeof detail.score === "number" && Number.isFinite(detail.score)) {
        map.set(detail.text.trim().toLowerCase(), Math.min(100, Math.max(0, Math.round(detail.score))));
      }
    }
    return map;
  }, [item.translationDetails]);

  const translations = useMemo(() => {
    if (!item.translation) return [];
    return item.translation
      .split(/[,;\n]+/)
      .map((t) => t.trim())
      .filter(Boolean);
  }, [item.translation]);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(item.text);
      setIsCopied(true);
      setCopyStatus("copied");
    } catch {
      setIsCopied(false);
      setCopyStatus("failed");
    }

    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setIsCopied(false);
      setCopyStatus("");
    }, COPY_FEEDBACK_DURATION_MS);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(item.id);
  };

  const resolveEffectiveTargetLang = () => {
    if (propTargetLang?.trim()) {
      return propTargetLang.trim();
    }
    const cacheLang = readTargetLangFromQueryCache(queryClient);
    const storageLang = readStoredTargetLang();
    if (preferStorageLangRef.current) {
      return storageLang ?? cacheLang ?? resolvedTargetLang ?? DEFAULT_TARGET_LANG;
    }
    return cacheLang ?? storageLang ?? resolvedTargetLang ?? DEFAULT_TARGET_LANG;
  };

  const handlePlayAudio = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlayingAudio) return;

    setIsPlayingAudio(true);
    setAudioStatus("");

    try {
      await playVocabularyAudio({
        text: item.text,
        audioUrl: item.audioUrl,
        lang: resolveEffectiveTargetLang(),
      });
    } catch {
      if (isMountedRef.current) {
        setAudioStatus("failed");
        toast.error(t("vocabulary.audioPlayFailed"));
      }
    } finally {
      if (isMountedRef.current) {
        setIsPlayingAudio(false);
      }
    }
  };

  const audioLabel = isPlayingAudio
    ? t("vocabulary.loadingAudio")
    : `${t("vocabulary.playAudio")} "${item.text}"`;
  const audioTitle = isPlayingAudio ? t("vocabulary.loadingAudio") : t("vocabulary.playAudio");
  const copyLabel = isWord
    ? `${t("vocabulary.copyWord")} "${item.text}"`
    : `${t("vocabulary.copyExpression")} "${item.text}"`;
  const copyTitle = isCopied
    ? t("vocabulary.copied")
    : isWord
    ? t("vocabulary.copyWord")
    : t("vocabulary.copyExpression");
  const deleteLabel = isWord ? t("vocabulary.deleteWord") : t("vocabulary.removeExpression");
  const ipaBlock =
    showIpa && isWord && item.ipa ? (
      <div className="mt-0.5">
        <span className="font-mono text-xs text-text-dim break-words">
          {item.ipa.startsWith("/") || item.ipa.startsWith("[")
            ? item.ipa
            : `[${item.ipa}]`}
        </span>
      </div>
    ) : null;

  return (
    <div
      className={cn(
        "rounded-xl border border-border/80 bg-surface shadow-xs hover:shadow-sm hover:border-brand/40 transition-all overflow-hidden touch-pan-y",
        isWord ? "word-card" : "expression-card"
      )}
      data-difficulty={item.mastery}
      data-id={item.id}
      data-word={isWord ? item.text : undefined}
      data-phrase={isWord ? undefined : item.text}
      data-translation={item.translation}
      data-swapped={isSwapped ? "true" : undefined}
    >
      <div
        role="button"
        tabIndex={0}
        className="accordion-trigger p-3 flex items-start justify-between gap-2.5 cursor-pointer select-none touch-pan-y"
        onClick={onToggleExpand}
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
            ref={dragHandleProps?.ref}
            {...(dragHandleProps?.attributes ?? {})}
            {...(dragHandleProps?.listeners ?? {})}
            onClick={(e) => e.stopPropagation()}
            className="card-drag-grip w-7 h-7 -ml-1 -mt-0.5 rounded-md flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-hover cursor-grab active:cursor-grabbing touch-none shrink-0"
            title={t("vocabulary.dragMasteryHint")}
            aria-label={t("vocabulary.dragMasteryHint")}
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>

          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={cn(
                  "font-heading font-bold text-sm sm:text-base break-words leading-snug",
                  isSwapped && !item.translation ? "text-text-dim italic" : "text-text"
                )}
              >
                {isSwapped ? item.translation || t("vocabulary.noTranslation") : item.text}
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
            {!isSwapped && ipaBlock}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 pt-0.5">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handlePlayAudio}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
              }
            }}
            disabled={isPlayingAudio}
            data-playing={isPlayingAudio ? "true" : undefined}
            data-failed={audioStatus === "failed" ? "true" : undefined}
            aria-busy={isPlayingAudio || undefined}
            className={cn(
              "w-6 h-6 rounded flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait",
              isPlayingAudio
                ? "text-brand bg-brand/10"
                : "text-text-dim hover:text-text hover:bg-surface-hover",
              isWord ? "play-word-btn" : "play-expr-btn"
            )}
            title={audioTitle}
            aria-label={audioLabel}
          >
            {isPlayingAudio ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <span className="sr-only" role="status">
            {audioStatus === "failed" ? t("vocabulary.audioPlayFailed") : ""}
          </span>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleCopy}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
              }
            }}
            data-copied={isCopied ? "true" : undefined}
            data-failed={copyStatus === "failed" ? "true" : undefined}
            className={cn(
              "w-6 h-6 rounded flex items-center justify-center transition-colors cursor-pointer",
              isCopied
                ? "text-status-strong bg-status-strong/10"
                : "text-text-dim hover:text-text hover:bg-surface-hover",
              isWord ? "copy-word-btn" : "copy-expr-btn"
            )}
            title={copyTitle}
            aria-label={copyLabel}
          >
            {isCopied ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <span className="sr-only" role="status">
            {copyStatus === "copied"
              ? t("vocabulary.copiedStatus")
              : copyStatus === "failed"
              ? t("vocabulary.copyFailedStatus")
              : ""}
          </span>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleDelete}
            disabled={isDeleting}
            className={cn(
              "w-6 h-6 rounded flex items-center justify-center text-text-dim hover:text-status-weak hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-50",
              isWord ? "delete-word-btn" : "delete-expr-btn"
            )}
            title={deleteLabel}
            aria-label={deleteLabel}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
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
        <div
          className="accordion-content p-3 pt-2.5 border-t border-border/40 bg-surface space-y-3 select-text cursor-auto"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {isSwapped ? (
            <div>
              <p className="font-heading font-bold text-sm sm:text-base text-text break-words leading-snug">
                {item.text}
              </p>
              {ipaBlock}
            </div>
          ) : translations.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {translations.map((trans, i) => {
                const score = translationScoreMap.get(trans.toLowerCase());
                const ratingTitle =
                  score !== undefined
                    ? t("vocabulary.translationRating", { score })
                    : undefined;
                return (
                  <span
                    key={i}
                    title={ratingTitle}
                    data-rating={score}
                    className={cn(
                      "inline-flex items-center text-xs font-semibold text-text leading-snug px-2 py-0.5 rounded-md bg-surface-subtle border border-border/60",
                      score !== undefined && "cursor-help hover:border-brand/50 transition-colors"
                    )}
                  >
                    {trans}
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="text-xs font-semibold text-text leading-snug break-words">
              {item.translation || t("vocabulary.noTranslation")}
            </p>
          )}

          <div className="divider-line h-px bg-border/40 w-full" />

          <VocabularyCardExamples examples={item.examples ?? []} />
        </div>
      )}
    </div>
  );
}
