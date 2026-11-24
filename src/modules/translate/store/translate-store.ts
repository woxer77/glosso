import { create } from "zustand";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { toast } from "sonner";

export type TranslateProvider = "auto" | "deepl" | "mymemory";

export interface TranslateState {
  isOpen: boolean;
  sourceText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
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
  setSelectedProvider: (provider: "auto" | "deepl" | "mymemory") => void;
  swapLanguages: () => void;
  clearText: () => void;
  translate: (provider?: "auto" | "deepl" | "mymemory") => Promise<void>;
}

export const useTranslateStore = create<TranslateState>((set, get) => ({
  isOpen: false,
  sourceText: "",
  translatedText: "",
  sourceLang: "en",
  targetLang: "ru",
  selectedProvider: "deepl",
  usedProvider: null,
  isLoading: false,
  error: null,

  open: (initialText = "") => {
    const text = initialText.trim();
    if (text) {
      const isCyrillic = /[а-яё]/i.test(text);
      set({
        isOpen: true,
        sourceText: text,
        sourceLang: isCyrillic ? "ru" : "en",
        targetLang: isCyrillic ? "en" : "ru",
        error: null,
      });
      // Автоматически запускаем перевод при передаче предзаполненного текста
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
    // Ограничение до 300 символов, как в мокапе
    const sliced = text.slice(0, 300);
    set({ sourceText: sliced });
  },

  setSourceLang: (sourceLang: string) => set({ sourceLang }),

  setTargetLang: (targetLang: string) => set({ targetLang }),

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
    const { sourceText, targetLang, selectedProvider, isLoading } = get();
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
