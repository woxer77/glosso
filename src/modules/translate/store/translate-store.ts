import { create } from "zustand";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { toast } from "sonner";
import { tCurrent } from "@/modules/i18n";
import {
  DEFAULT_NATIVE_LANG,
  DEFAULT_TARGET_LANG,
  normalizeLegacyLanguageCode,
  readClientPreferences,
} from "@/modules/settings";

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
  hasCustomProviderSelection: boolean;
  pendingAutoTranslateText: string | null;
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
  syncPreferredProvider: (provider: "deepl" | "mymemory") => void;
  flushPendingAutoTranslate: () => void;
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
  hasCustomProviderSelection: false,
  pendingAutoTranslateText: null,
  selectedProvider: "deepl",
  usedProvider: null,
  isLoading: false,
  error: null,

  open: (initialText = "") => {
    const text = initialText.trim().slice(0, 300);
    const preferredProvider = readClientPreferences().translationEngine;
    if (text) {
      set({
        isOpen: true,
        sourceText: text,
        translatedText: "",
        usedProvider: null,
        selectedProvider: preferredProvider,
        hasCustomProviderSelection: false,
        pendingAutoTranslateText: text,
        error: null,
      });
    } else {
      set({
        isOpen: true,
        usedProvider: null,
        selectedProvider: preferredProvider,
        hasCustomProviderSelection: false,
        pendingAutoTranslateText: null,
        error: null,
      });
    }
  },

  close: () =>
    set({
      isOpen: false,
      pendingAutoTranslateText: null,
      hasCustomProviderSelection: false,
    }),

  toggle: () => {
    const current = get().isOpen;
    if (current) {
      set({
        isOpen: false,
        pendingAutoTranslateText: null,
        hasCustomProviderSelection: false,
      });
    } else {
      const preferredProvider = readClientPreferences().translationEngine;
      set({
        isOpen: true,
        usedProvider: null,
        selectedProvider: preferredProvider,
        hasCustomProviderSelection: false,
        pendingAutoTranslateText: null,
        error: null,
      });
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
    const nextSource = normalizeLegacyLanguageCode(
      settings.targetLang,
      DEFAULT_TARGET_LANG
    );
    const nextTarget = normalizeLegacyLanguageCode(
      settings.nativeLang,
      DEFAULT_NATIVE_LANG
    );
    const { hasCustomLanguageSelection } = get();

    set({
      defaultSourceLang: nextSource,
      defaultTargetLang: nextTarget,
      ...(hasCustomLanguageSelection
        ? {}
        : { sourceLang: nextSource, targetLang: nextTarget }),
    });
  },

  flushPendingAutoTranslate: () => {
    const {
      pendingAutoTranslateText,
      defaultSourceLang,
      defaultTargetLang,
      hasCustomLanguageSelection,
    } = get();
    if (!pendingAutoTranslateText) return;

    const text = pendingAutoTranslateText;
    const isCyrillic = /[а-яёіїєґ]/i.test(text);
    const shouldFlipForCyrillic =
      !hasCustomLanguageSelection &&
      isCyrillic &&
      (defaultTargetLang === "ru" || defaultTargetLang === "uk");

    set({
      pendingAutoTranslateText: null,
      sourceText: text,
      ...(shouldFlipForCyrillic
        ? { sourceLang: defaultTargetLang, targetLang: defaultSourceLang }
        : !hasCustomLanguageSelection
          ? { sourceLang: defaultSourceLang, targetLang: defaultTargetLang }
          : {}),
    });

    void get().translate();
  },

  syncPreferredProvider: (provider: "deepl" | "mymemory") => {
    if (!get().hasCustomProviderSelection) {
      set({ selectedProvider: provider, usedProvider: null });
    }
  },

  setSelectedProvider: (selectedProvider: "auto" | "deepl" | "mymemory") =>
    set({
      selectedProvider,
      hasCustomProviderSelection: true,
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
      const message = getApiErrorMessage(error, tCurrent("translate.failedToast"));
      set({
        error: message,
        isLoading: false,
      });
      toast.error(message);
    }
  },
}));
