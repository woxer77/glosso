import { NATIVE_LANGUAGE_OPTIONS } from "@/modules/settings";

const SPEECH_LANG_MAP: Record<string, string> = {
  "en-US": "en-US",
  "en-UK": "en-GB",
  en: "en-US",
  de: "de-DE",
  es: "es-ES",
  fr: "fr-FR",
  it: "it-IT",
  zh: "zh-CN",
  ja: "ja-JP",
  ru: "ru-RU",
};

export function resolveNativeTranslationLabel(nativeLang?: string): string {
  if (!nativeLang) return "Translation";
  const match = NATIVE_LANGUAGE_OPTIONS.find((option) => option.code === nativeLang);
  return match ? `${match.promptName} Translation` : "Translation";
}

export function resolveSpeechLang(targetLang?: string): string {
  if (!targetLang) return "en-US";
  return SPEECH_LANG_MAP[targetLang] ?? targetLang;
}
