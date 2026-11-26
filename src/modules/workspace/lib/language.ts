import {
  DEFAULT_NATIVE_LANG,
  DEFAULT_TARGET_LANG,
  PLATFORM_LANGUAGE_OPTIONS,
  normalizeLegacyLanguageCode,
} from "@/modules/settings";

export function resolveNativeTranslationLabel(nativeLang?: string): string {
  if (!nativeLang) return "Translation";
  const normalized = normalizeLegacyLanguageCode(nativeLang, DEFAULT_NATIVE_LANG);
  const match = PLATFORM_LANGUAGE_OPTIONS.find((option) => option.code === normalized);
  return match ? `${match.promptName} Translation` : "Translation";
}

export function resolveSpeechLang(targetLang?: string): string {
  if (!targetLang) return "en-US";
  const trimmed = targetLang.trim().toLowerCase();
  if (trimmed === "en-uk" || trimmed === "en-gb") {
    return "en-GB";
  }
  const normalized = normalizeLegacyLanguageCode(targetLang, DEFAULT_TARGET_LANG);
  const match = PLATFORM_LANGUAGE_OPTIONS.find((option) => option.code === normalized);
  return match?.speechLocale ?? "en-US";
}
