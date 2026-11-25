import { create } from "zustand";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { toast } from "sonner";
import { DEFAULT_NATIVE_LANG, DEFAULT_TARGET_LANG } from "@/modules/settings";

export type TranslateProvider = "auto" | "deepl" | "mymemory";

export interface TranslateState {
  isOpen: boolean;
  sourceText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  defaultSourceLang: string;
  defaultTargetLang: string;
  hasCustomLanguageSelection: boolean;
  selectedProvider: "auto" | "deepl" | "mymemory";
  usedProvider: "deepl" | "mymemory" | null;
  isLoading: boolean;
  error: string | null;

  open: (initialText?: string) => void;
  close: () => void;
  toggle: () => void;
  setSourceText: (text: string) => void;
  setSourceLang: (lang: string) => void;
  setTargetLang: (lang: string) => void;
  syncFromSettings: (settings: { nativeLang?: string; targetLang?: string }) => void;
  setSelectedProvider: (provider: "auto" | "deepl" | "mymemory") => void;
  swapLanguages: () => void;
  clearText: () => void;
  translate: (provider?: "auto" | "deepl" | "mymemory") => Promise<void>;
}

export const useTranslateStore = create<TranslateState>((set, get) => ({
  isOpen: false,
  sourceText: "",
  translatedText: "",
  sourceLang: DEFAULT_TARGET_LANG,
  targetLang: DEFAULT_NATIVE_LANG,
  defaultSourceLang: DEFAULT_TARGET_LANG,
  defaultTargetLang: DEFAULT_NATIVE_LANG,
  hasCustomLanguageSelection: false,
  selectedProvider: "deepl",
  usedProvider: null,
  isLoading: false,
  error: null,

  open: (initialText = "") => {
    const text = initialText.trim();
    if (text) {
      const { defaultSourceLang, defaultTargetLang } = get();
      const isCyrillic = /[а-яё]/i.test(text);
      const shouldFlipForCyrillic = isCyrillic && defaultTargetLang === "ru";
      set({
        isOpen: true,
        sourceText: text,
        sourceLang: shouldFlipForCyrillic ? defaultTargetLang : defaultSourceLang,
        targetLang: shouldFlipForCyrillic ? defaultSourceLang : defaultTargetLang,
        error: null,
      });
      void get().translate();
    } else {
      set({ isOpen: true, error: null });
    }
  },

  close: () => set({ isOpen: false }),

  toggle: () => {
    const current = get().isOpen;
    if (current) {
      set({ isOpen: false });
    } else {
      set({ isOpen: true, error: null });
    }
  },

  setSourceText: (text: string) => {
    const sliced = text.slice(0, 300);
    set({ sourceText: sliced });
  },

  setSourceLang: (sourceLang: string) =>
    set({ sourceLang, hasCustomLanguageSelection: true }),

  setTargetLang: (targetLang: string) =>
    set({ targetLang, hasCustomLanguageSelection: true }),

  syncFromSettings: (settings) => {
    const nextSource = settings.targetLang || DEFAULT_TARGET_LANG;
    const nextTarget = settings.nativeLang || DEFAULT_NATIVE_LANG;
    const { hasCustomLanguageSelection } = get();

    set({
      defaultSourceLang: nextSource,
      defaultTargetLang: nextTarget,
      ...(hasCustomLanguageSelection
        ? {}
        : { sourceLang: nextSource, targetLang: nextTarget }),
    });
  },

  setSelectedProvider: (selectedProvider: "auto" | "deepl" | "mymemory") =>
    set({
      selectedProvider,
      usedProvider: selectedProvider === "auto" ? null : selectedProvider,
    }),

  swapLanguages: () => {
    const { sourceLang, targetLang, sourceText, translatedText } = get();
    set({
      sourceLang: targetLang,
      targetLang: sourceLang,
      hasCustomLanguageSelection: true,
      sourceText: translatedText ? translatedText.slice(0, 300) : sourceText,
      translatedText: translatedText ? sourceText : "",
    });
  },

  clearText: () =>
    set({
      sourceText: "",
      translatedText: "",
      error: null,
      usedProvider: null,
    }),

  translate: async (providerOverride?: "auto" | "deepl" | "mymemory") => {
    const { sourceText, sourceLang, targetLang, selectedProvider, isLoading } = get();
    const text = sourceText.trim();
    if (!text || isLoading) return;

    const providerToUse = providerOverride || selectedProvider;

    set({
      isLoading: true,
      error: null,
      ...(providerOverride
        ? {
            selectedProvider: providerOverride,
            usedProvider: providerOverride === "auto" ? null : providerOverride,
          }
        : {}),
    });

    try {
      const response = await apiClient.post("/api/translate", {
        text,
        sourceLang,
        targetLang,
        provider: providerToUse,
      });

      const payload = response.data?.data || response.data;
      const translated = payload?.translatedText || "";
      const provider =
        (payload?.provider as "deepl" | "mymemory") ||
        (providerToUse === "mymemory" ? "mymemory" : "deepl");

      set({
        translatedText: translated,
        usedProvider: provider,
        isLoading: false,
      });
    } catch (error) {
      const message = getApiErrorMessage(error, "Translation failed. Please try again.");
      set({
        error: message,
        isLoading: false,
      });
      toast.error(message);
    }
  },
}));
