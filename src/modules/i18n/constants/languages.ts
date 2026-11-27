import type { PlatformLanguageCode } from "@/modules/settings/constants/languages";

export type InterfaceLanguageCode = "en" | "ru" | "uk" | "es" | "de" | "fr";

export const INTERFACE_LANGUAGE_MENU_ORDER: readonly PlatformLanguageCode[] = [
  "en",
  "ru",
  "uk",
  "es",
  "de",
  "fr",
] as const;

export const INTERFACE_LANG_STORAGE_KEY = "glosso.interfaceLang";

export interface InterfaceLanguageMeta {
  code: PlatformLanguageCode;
  label: string;
  shortCode: string;
  hasNativeDictionary: boolean;
}

export const INTERFACE_LANGUAGE_OPTIONS: readonly InterfaceLanguageMeta[] = [
  { code: "en", label: "English", shortCode: "EN", hasNativeDictionary: true },
  { code: "ru", label: "Русский", shortCode: "RU", hasNativeDictionary: true },
  { code: "uk", label: "Українська", shortCode: "UK", hasNativeDictionary: true },
  { code: "es", label: "Español", shortCode: "ES", hasNativeDictionary: true },
  { code: "de", label: "Deutsch", shortCode: "DE", hasNativeDictionary: true },
  { code: "fr", label: "Français", shortCode: "FR", hasNativeDictionary: true },
] as const;

const PLATFORM_LANGUAGE_SET = new Set<string>(INTERFACE_LANGUAGE_MENU_ORDER);

export function isSupportedPlatformLanguage(code: string | null | undefined): code is PlatformLanguageCode {
  return typeof code === "string" && PLATFORM_LANGUAGE_SET.has(code);
}

/** Resolves any platform language code to an implemented UI locale, falling back to "en". */
export function resolveEffectiveLocale(code: PlatformLanguageCode | string): InterfaceLanguageCode {
  if (isSupportedPlatformLanguage(code)) {
    return code;
  }
  return "en";
}
