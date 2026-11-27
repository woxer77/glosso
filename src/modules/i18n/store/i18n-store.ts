"use client";

import { useCallback, useEffect } from "react";
import { create } from "zustand";
import type { PlatformLanguageCode } from "@/modules/settings/constants/languages";
import {
  INTERFACE_LANG_STORAGE_KEY,
  isSupportedPlatformLanguage,
  resolveEffectiveLocale,
  type InterfaceLanguageCode,
} from "../constants/languages";
import { enDictionary, type TranslationDictionary, type TranslationKey } from "../dictionaries/en";
import { ruDictionary } from "../dictionaries/ru";
import { ukDictionary } from "../dictionaries/uk";
import { esDictionary } from "../dictionaries/es";
import { deDictionary } from "../dictionaries/de";
import { frDictionary } from "../dictionaries/fr";

const DICTIONARIES: Record<InterfaceLanguageCode, TranslationDictionary> = {
  en: enDictionary,
  ru: ruDictionary,
  uk: ukDictionary,
  es: esDictionary,
  de: deDictionary,
  fr: frDictionary,
};

function readStoredInterfaceLanguage(): PlatformLanguageCode {
  if (typeof window === "undefined") return "en";
  try {
    const raw = window.localStorage.getItem(INTERFACE_LANG_STORAGE_KEY);
    return isSupportedPlatformLanguage(raw) ? raw : "en";
  } catch {
    return "en";
  }
}

function writeStoredInterfaceLanguage(code: PlatformLanguageCode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INTERFACE_LANG_STORAGE_KEY, code);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function syncDocumentLang(code: PlatformLanguageCode): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = resolveEffectiveLocale(code);
}

export function translateKey(
  locale: InterfaceLanguageCode,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[locale] ?? enDictionary;
  let template = dict[key] ?? enDictionary[key] ?? key;

  if (params) {
    template = template.replace(/\{(\w+)\}/g, (match, paramName: string) =>
      Object.prototype.hasOwnProperty.call(params, paramName) ? String(params[paramName]) : match
    );
  }

  return template;
}

interface I18nStoreState {
  lang: PlatformLanguageCode;
  hydrated: boolean;
  hydrate: () => void;
  setLang: (code: PlatformLanguageCode) => void;
}

export const useI18nStore = create<I18nStoreState>((set) => ({
  lang: "en",
  hydrated: false,
  hydrate: () => {
    const stored = readStoredInterfaceLanguage();
    syncDocumentLang(stored);
    set({ lang: stored, hydrated: true });
  },
  setLang: (code) => {
    const nextLang: PlatformLanguageCode = isSupportedPlatformLanguage(code) ? code : "en";
    writeStoredInterfaceLanguage(nextLang);
    syncDocumentLang(nextLang);
    set({ lang: nextLang, hydrated: true });
  },
}));

export function tCurrent(
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const locale = resolveEffectiveLocale(useI18nStore.getState().lang);
  return translateKey(locale, key, params);
}

export function useTranslation() {
  const lang = useI18nStore((s) => s.lang);
  const hydrated = useI18nStore((s) => s.hydrated);
  const hydrate = useI18nStore((s) => s.hydrate);
  const setLang = useI18nStore((s) => s.setLang);

  useEffect(() => {
    if (!hydrated) {
      hydrate();
    }
  }, [hydrated, hydrate]);

  const locale = resolveEffectiveLocale(lang);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translateKey(locale, key, params),
    [locale]
  );

  return { lang, locale, setLang, t };
}
