import { ValidationError } from "@/lib/errors";

export type NativeLanguageCode = "ru" | "en" | "de" | "es" | "fr" | "it" | "zh" | "ja";
export type TargetLanguageCode = "en-US" | "en-UK" | "de" | "es" | "fr";

export interface LanguageOption {
  code: string;
  label: string;
  promptName: string;
  enabled: boolean;
}

export const DEFAULT_NATIVE_LANG: NativeLanguageCode = "ru";
export const DEFAULT_TARGET_LANG: TargetLanguageCode = "en-US";

export const NATIVE_LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: "ru", label: "Russian", promptName: "Russian", enabled: true },
  { code: "en", label: "English (US)", promptName: "English", enabled: true },
  { code: "de", label: "German (Deutsch)", promptName: "German", enabled: true },
  { code: "es", label: "Spanish (Español)", promptName: "Spanish", enabled: true },
  { code: "fr", label: "French (Français)", promptName: "French", enabled: true },
  { code: "it", label: "Italian (Italiano)", promptName: "Italian", enabled: true },
  { code: "zh", label: "Chinese (中文)", promptName: "Chinese", enabled: true },
  { code: "ja", label: "Japanese (日本語)", promptName: "Japanese", enabled: true },
] as const;

export const TARGET_LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: "en-US", label: "English (US) — Native Video", promptName: "English", enabled: true },
  { code: "en-UK", label: "English (UK) — BBC & Oxford", promptName: "English", enabled: true },
  { code: "de", label: "German (Deutsch) — Coming soon", promptName: "German", enabled: false },
  { code: "es", label: "Spanish (Español) — Coming soon", promptName: "Spanish", enabled: false },
  { code: "fr", label: "French (Français) — Coming soon", promptName: "French", enabled: false },
] as const;

/** Validates that a native language code is supported and enabled. */
export function validateNativeLanguage(code: string): NativeLanguageCode {
  const match = NATIVE_LANGUAGE_OPTIONS.find((option) => option.code === code && option.enabled);
  if (!match) {
    throw new ValidationError(`Unsupported native language: "${code}"`);
  }
  return match.code as NativeLanguageCode;
}

/** Validates that a target language code exists and is currently enabled. */
export function validateTargetLanguage(code: string): TargetLanguageCode {
  const match = TARGET_LANGUAGE_OPTIONS.find((option) => option.code === code);
  if (!match) {
    throw new ValidationError(`Unsupported target language: "${code}"`);
  }
  if (!match.enabled) {
    throw new ValidationError(`Target language "${match.label}" is not yet available`);
  }
  return match.code as TargetLanguageCode;
}
