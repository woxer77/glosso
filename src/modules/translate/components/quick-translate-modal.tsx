"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Check, Copy, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useTranslateStore } from "../store/translate-store";

export function QuickTranslateModal() {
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
    usedProvider,
    swapLanguages,
    clearText,
    translate,
    isLoading,
  } = useTranslateStore();

  const [isCopied, setIsCopied] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Global hotkeys listener: Ctrl+T, Cmd+T, Alt+T, Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isModifierT =
        (e.ctrlKey || e.metaKey || e.altKey) && (e.key === "t" || e.key === "T");

      if (isModifierT) {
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

  // Autofocus when modal opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        textareaRef.current?.focus();
        textareaRef.current?.select();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setIsCopied(true);
      toast.success("Translation copied to clipboard");
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  const handleSwap = () => {
    setIsSwapping(true);
    swapLanguages();
    setTimeout(() => setIsSwapping(false), 300);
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
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="relative w-full max-w-2xl rounded-2xl border border-border/80 bg-surface/98 shadow-2xl ring-1 ring-white/5 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3 bg-surface-subtle/30 shrink-0">
          <h2
            id="quick-translate-title"
            className="font-heading font-bold text-base sm:text-lg text-text tracking-tight"
          >
            Quick Translate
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
            <button
              type="button"
              id="close-quick-translate-btn"
              onClick={close}
              className="w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-hover active:scale-95 text-text-muted hover:text-text flex items-center justify-center transition-all cursor-pointer"
              aria-label="Close Translate"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body (Integrated Dual Panes) */}
        <div className="p-6 space-y-4 overflow-y-auto max-h-[80vh]">
          {/* Unified Panes Container */}
          <div className="rounded-xl border border-border/30 bg-surface/25">
            {/* Top bar: Header with Selectors & Swap */}
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-border/25">
              <div className="flex items-center">
                <select
                  id="translate-source-lang"
                  aria-label="Source language"
                  value={sourceLang}
                  onChange={(e) => setSourceLang(e.target.value)}
                  className="bg-transparent text-text text-sm font-medium focus:outline-none cursor-pointer"
                >
                  <option value="en" className="bg-surface text-text">
                    english
                  </option>
                  <option value="ru" className="bg-surface text-text">
                    russian
                  </option>
                </select>
              </div>

              <button
                type="button"
                id="btn-swap-languages"
                onClick={handleSwap}
                className="w-7 h-7 rounded-lg text-text-dim hover:text-text hover:bg-surface/70 active:scale-95 flex items-center justify-center cursor-pointer transition-all"
                title="Swap languages"
                aria-label="Swap languages"
              >
                <ArrowLeftRight
                  id="swap-icon"
                  className={cn(
                    "w-3.5 h-3.5 transition-transform duration-300",
                    isSwapping && "rotate-180"
                  )}
                />
              </button>

              <div className="flex items-center">
                <select
                  id="translate-target-lang"
                  aria-label="Target language"
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="bg-transparent text-text text-sm font-medium focus:outline-none cursor-pointer text-right"
                >
                  <option value="ru" className="bg-surface text-text">
                    russian
                  </option>
                  <option value="en" className="bg-surface text-text">
                    english
                  </option>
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
                    placeholder="Type text to translate..."
                    maxLength={300}
                    className="w-full pr-7 bg-transparent text-text text-base sm:text-lg focus:outline-none resize-none leading-relaxed placeholder:text-text-dim/40 min-h-[115px]"
                  />
                  {sourceText && (
                    <button
                      type="button"
                      id="btn-clear-translate"
                      onClick={clearText}
                      className="absolute top-0 right-0 w-7 h-7 rounded hover:bg-surface text-text-dim hover:text-text flex items-center justify-center transition-colors cursor-pointer"
                      title="Clear text"
                      aria-label="Clear text"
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
                <div>
                  {isLoading ? (
                    <div className="flex items-center gap-2.5 text-text-muted py-6">
                      <Loader2 className="w-5 h-5 animate-spin text-brand" />
                      <span className="text-sm font-medium">Translating...</span>
                    </div>
                  ) : translatedText ? (
                    <p
                      id="translate-result-text"
                      className="text-base sm:text-lg text-text/95 leading-relaxed break-words"
                    >
                      {translatedText}
                    </p>
                  ) : (
                    <p className="text-base text-text-dim/40 italic">
                      Translation will appear here...
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-end pt-2">
                  <button
                    type="button"
                    id="btn-copy-translation"
                    disabled={!translatedText || isLoading}
                    onClick={handleCopy}
                    className="w-7 h-7 rounded-lg text-text-dim hover:text-text hover:bg-surface/70 active:scale-95 flex items-center justify-center cursor-pointer transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Copy translation text"
                    aria-label="Copy translation text"
                  >
                    {isCopied ? (
                      <Check id="copy-icon" className="w-4 h-4 text-brand" />
                    ) : (
                      <Copy id="copy-icon" className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Action Bar */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border/40">
            <button
              type="button"
              id="btn-done-translate"
              onClick={close}
              className="h-10 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover active:scale-[0.98] text-text text-sm font-semibold transition-all cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              id="btn-do-translate"
              disabled={!sourceText.trim() || isLoading}
              onClick={() => void translate()}
              className="h-10 px-5 py-2 rounded-xl bg-brand hover:bg-brand-hover active:scale-[0.98] text-brand-fg text-sm font-heading font-bold flex items-center justify-center transition-all shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Translate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
