import { create } from "zustand";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { toast } from "sonner";

export interface TranslateState {
  isOpen: boolean;
  sourceText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  selectedProvider: "deepl" | "mymemory";
  usedProvider: "deepl" | "mymemory" | null;
  isLoading: boolean;
  error: string | null;

  open: (initialText?: string) => void;
  close: () => void;
  toggle: () => void;
  setSourceText: (text: string) => void;
  setSourceLang: (lang: string) => void;
  setTargetLang: (lang: string) => void;
  setSelectedProvider: (provider: "deepl" | "mymemory") => void;
  swapLanguages: () => void;
  clearText: () => void;
  translate: () => Promise<void>;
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

  setSelectedProvider: (selectedProvider: "deepl" | "mymemory") =>
    set({ selectedProvider }),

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

  translate: async () => {
    const { sourceText, targetLang, isLoading } = get();
    const text = sourceText.trim();
    if (!text || isLoading) return;

    set({ isLoading: true, error: null });

    try {
      const response = await apiClient.post("/api/translate", {
        text,
        targetLang,
      });

      const payload = response.data?.data || response.data;
      const translated = payload?.translatedText || "";
      const provider = (payload?.provider as "deepl" | "mymemory") || "deepl";

      set({
        translatedText: translated,
        usedProvider: provider,
        selectedProvider: provider,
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
