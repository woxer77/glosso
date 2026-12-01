"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Check, Copy, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useBackdropClose } from "@/hooks/use-backdrop-close";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import {
  PLATFORM_LANGUAGE_OPTIONS,
  useClientPreferences,
} from "@/modules/settings";
import { useTranslateStore } from "../store/translate-store";

export interface TranslateLanguageOption {
  code: string;
  label: string;
}

export function buildTranslateLanguageOptions(): TranslateLanguageOption[] {
  return PLATFORM_LANGUAGE_OPTIONS.map((option) => ({
    code: option.code,
    label: option.label,
  }));
}

export function isQuickTranslateHotkey(e: {
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  code: string;
}): boolean {
  const isAltT = !e.ctrlKey && !e.metaKey && e.altKey && !e.shiftKey && e.code === "KeyT";
  const isCtrlAltT = (e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey && e.code === "KeyT";
  return isAltT || isCtrlAltT;
}

export function QuickTranslateModal({
  defaultOpen = false,
}: { defaultOpen?: boolean } = {}) {
  const {
    isOpen,
    close,
    toggle,
    sourceText,
    setSourceText,
    translatedText,
    sourceLang,
    setSourceLang,
    targetLang,
    setTargetLang,
    selectedProvider,
    setSelectedProvider,
    syncPreferredProvider,
    usedProvider,
    swapLanguages,
    syncFromSettings,
    flushPendingAutoTranslate,
    clearText,
    translate,
    isLoading,
  } = useTranslateStore();

  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const languageOptions = useMemo(() => buildTranslateLanguageOptions(), []);

  const { translationEngine } = useClientPreferences();
  const backdropProps = useBackdropClose(close);

  useEffect(() => {
    syncPreferredProvider(translationEngine);
  }, [translationEngine, syncPreferredProvider]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    };
  }, []);

  // Global hotkeys listener: Alt+T, Ctrl+Alt+T (Cmd+Alt+T on macOS), and Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isQuickTranslateHotkey(e)) {
        e.preventDefault();
        toggle();
        return;
      }

      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        close();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, toggle, close]);

  // Autofocus and sync user language pair from settings when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    apiClient
      .get<{ settings?: { nativeLang?: string; targetLang?: string }; nativeLang?: string; targetLang?: string }>(
        "/api/settings"
      )
      .then((res) => {
        if (cancelled) return;
        const payload = res.data?.settings ?? res.data;
        if (payload?.nativeLang || payload?.targetLang) {
          syncFromSettings({
            nativeLang: payload.nativeLang,
            targetLang: payload.targetLang,
          });
        }
      })
      .catch(() => {
        // Keep current defaults if user settings request fails
      })
      .finally(() => {
        if (!cancelled) {
          flushPendingAutoTranslate();
        }
      });

    const timer = setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.select();
    }, 50);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen, syncFromSettings, flushPendingAutoTranslate]);

  if (!isOpen && !defaultOpen) return null;

  const handleCopy = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setIsCopied(true);
      toast.success(t("translate.copiedToast"));
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error(t("translate.copyFailedToast"));
    }
  };

  const handleSwap = () => {
    setIsSwapping(true);
    swapLanguages();
    if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    swapTimerRef.current = setTimeout(() => setIsSwapping(false), 300);
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void translate();
    }
  };

  const activeProvider =
    usedProvider || (selectedProvider === "auto" ? "deepl" : selectedProvider);

  const handleProviderSelect = (provider: "deepl" | "mymemory") => {
    setSelectedProvider(provider);
    if (sourceText.trim() && translatedText) {
      void translate(provider);
    }
  };

  return (
    <div
      id="quick-translate-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-xs select-none md:select-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-translate-title"
      {...backdropProps}
    >
      <div className="relative w-full max-w-2xl rounded-2xl border border-border/80 bg-surface/98 shadow-2xl ring-1 ring-white/5 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3 bg-surface-subtle/30 shrink-0">
          <h2
            id="quick-translate-title"
            className="font-heading font-bold text-base sm:text-lg text-text tracking-tight"
          >
            {t("translate.title")}
          </h2>

          {/* Provider Selector in Header */}
          <div className="flex items-center gap-2.5">
            <div
              className="inline-flex p-0.5 rounded-lg bg-surface border border-border text-xs shadow-2xs"
              role="radiogroup"
            >
              <button
                type="button"
                id="provider-btn-deepl"
                onClick={() => handleProviderSelect("deepl")}
                className={cn(
                  "translate-provider-chip px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer",
                  activeProvider === "deepl"
                    ? "bg-brand text-brand-fg font-bold shadow-xs"
                    : "text-text-muted hover:text-text font-medium"
                )}
                data-provider="deepl"
                aria-checked={activeProvider === "deepl"}
              >
                DeepL
              </button>
              <button
                type="button"
                id="provider-btn-mymemory"
                onClick={() => handleProviderSelect("mymemory")}
                className={cn(
                  "translate-provider-chip px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer",
                  activeProvider === "mymemory"
                    ? "bg-brand text-brand-fg font-bold shadow-xs"
                    : "text-text-muted hover:text-text font-medium"
                )}
                data-provider="mymemory"
                aria-checked={activeProvider === "mymemory"}
              >
                MyMemory
              </button>
            </div>
            <Button
              type="button"
              id="close-quick-translate-btn"
              variant="outline"
              size="icon"
              onClick={close}
              aria-label={t("translate.close")}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Modal Body (Integrated Dual Panes) */}
        <div className="p-6 space-y-4 overflow-y-auto max-h-[80vh]">
          {/* Unified Panes Container */}
          <div className="rounded-xl border border-border/30 bg-surface/25">
            {/* Top bar: Header with Selectors & Swap */}
            <div className="px-3 sm:px-4 py-2.5 flex items-center gap-1.5 sm:gap-2 min-w-0 border-b border-border/25">
              <div className="flex-1 min-w-0 flex items-center">
                <select
                  id="translate-source-lang"
                  aria-label={t("translate.sourceLangAria")}
                  value={sourceLang}
                  onChange={(e) => setSourceLang(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-text text-sm font-medium focus:outline-none cursor-pointer truncate"
                >
                  {languageOptions.map((option) => (
                    <option key={option.code} value={option.code} className="bg-surface text-text">
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="button"
                id="btn-swap-languages"
                variant="ghost"
                size="icon"
                onClick={handleSwap}
                className="w-7 h-7 shrink-0 rounded-lg text-text-dim hover:text-text hover:bg-surface/70"
                title={t("translate.swapLanguages")}
                aria-label={t("translate.swapLanguages")}
              >
                <ArrowLeftRight
                  id="swap-icon"
                  className={cn(
                    "w-3.5 h-3.5 transition-transform duration-300",
                    isSwapping && "rotate-180"
                  )}
                />
              </Button>

              <div className="flex-1 min-w-0 flex items-center">
                <select
                  id="translate-target-lang"
                  aria-label={t("translate.targetLangAria")}
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-text text-sm font-medium focus:outline-none cursor-pointer truncate"
                >
                  {languageOptions.map((option) => (
                    <option key={option.code} value={option.code} className="bg-surface text-text">
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dual Editor Columns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border/25 min-h-[190px]">
              {/* Left: Source */}
              <div className="p-4 sm:p-5 flex flex-col justify-between">
                <div className="relative w-full flex-1">
                  <textarea
                    ref={textareaRef}
                    id="translate-source-text"
                    rows={4}
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    onKeyDown={handleTextareaKeyDown}
                    placeholder={t("translate.placeholder")}
                    maxLength={300}
                    className="w-full pr-7 bg-transparent text-text text-base sm:text-lg focus:outline-none resize-none leading-relaxed placeholder:text-text-dim/40 min-h-[115px]"
                  />
                  {sourceText && (
                    <button
                      type="button"
                      id="btn-clear-translate"
                      onClick={clearText}
                      className="absolute top-0 right-0 w-7 h-7 rounded hover:bg-surface text-text-dim hover:text-text flex items-center justify-center transition-colors cursor-pointer"
                      title={t("translate.clearText")}
                      aria-label={t("translate.clearText")}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-end pt-2 text-xs text-text-dim/60">
                  <span id="translate-char-count">{sourceText.length} / 300</span>
                </div>
              </div>

              {/* Right: Result */}
              <div
                id="translate-result-card"
                className="p-4 sm:p-5 bg-transparent flex flex-col justify-between"
              >
                <div
                  id="translate-result-container"
                  className="flex-1 min-h-[115px]"
                >
                  {isLoading ? (
                    <div
                      id="translate-loading-indicator"
                      className="flex items-center gap-2.5 text-text-muted text-base sm:text-lg leading-relaxed"
                      role="status"
                      aria-live="polite"
                    >
                      <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-brand shrink-0" />
                      <span className="font-medium">{t("translate.translating")}</span>
                    </div>
                  ) : translatedText ? (
                    <p
                      id="translate-result-text"
                      className="text-base sm:text-lg text-text/95 leading-relaxed break-words"
                    >
                      {translatedText}
                    </p>
                  ) : (
                    <p className="text-base sm:text-lg text-text-dim/40 italic leading-relaxed">
                      {t("translate.emptyResult")}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-end pt-2">
                  <Button
                    type="button"
                    id="btn-copy-translation"
                    variant="ghost"
                    size="icon"
                    disabled={!translatedText || isLoading}
                    onClick={handleCopy}
                    className="w-7 h-7 rounded-lg text-text-dim hover:text-text hover:bg-surface/70 disabled:opacity-30"
                    title={t("translate.copyTranslation")}
                    aria-label={t("translate.copyTranslation")}
                  >
                    {isCopied ? (
                      <Check id="copy-icon" className="w-4 h-4 text-brand" />
                    ) : (
                      <Copy id="copy-icon" className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Action Bar */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border/40">
            <Button
              type="button"
              id="btn-done-translate"
              variant="outline"
              onClick={close}
            >
              {t("common.close")}
            </Button>
            <Button
              type="button"
              id="btn-do-translate"
              disabled={!sourceText.trim() || isLoading}
              isLoading={isLoading}
              onClick={() => void translate()}
            >
              {t("translate.translateBtn")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
