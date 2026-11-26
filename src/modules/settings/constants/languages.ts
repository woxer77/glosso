import { ValidationError } from "@/lib/errors";

export type PlatformLanguageCode = "en" | "es" | "ru" | "uk" | "de" | "fr";
export type NativeLanguageCode = PlatformLanguageCode;
export type TargetLanguageCode = PlatformLanguageCode;

export interface LanguageOption {
  code: PlatformLanguageCode;
  label: string;
  promptName: string;
  speechLocale: string;
  enabled: true;
}

export const DEFAULT_NATIVE_LANG: NativeLanguageCode = "ru";
export const DEFAULT_TARGET_LANG: TargetLanguageCode = "en";

export const PLATFORM_LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: "en", label: "English", promptName: "English", speechLocale: "en-US", enabled: true },
  { code: "es", label: "Spanish (Español)", promptName: "Spanish", speechLocale: "es-ES", enabled: true },
  { code: "ru", label: "Russian (Русский)", promptName: "Russian", speechLocale: "ru-RU", enabled: true },
  { code: "uk", label: "Ukrainian (Українська)", promptName: "Ukrainian", speechLocale: "uk-UA", enabled: true },
  { code: "de", label: "German (Deutsch)", promptName: "German", speechLocale: "de-DE", enabled: true },
  { code: "fr", label: "French (Français)", promptName: "French", speechLocale: "fr-FR", enabled: true },
] as const;

export const NATIVE_LANGUAGE_OPTIONS = PLATFORM_LANGUAGE_OPTIONS;
export const TARGET_LANGUAGE_OPTIONS = PLATFORM_LANGUAGE_OPTIONS;

const LEGACY_CODE_ALIASES = new Map<string, PlatformLanguageCode>([
  ["en-us", "en"],
  ["en-uk", "en"],
  ["en-gb", "en"],
  ["fr-fr", "fr"],
]);

function resolvePlatformLanguageCode(code: string): PlatformLanguageCode | undefined {
  const normalized = code.trim().toLowerCase();
  const alias = LEGACY_CODE_ALIASES.get(normalized);
  if (alias) {
    return alias;
  }
  return PLATFORM_LANGUAGE_OPTIONS.find((option) => option.code === normalized)?.code;
}

/** Normalizes legacy DB codes (e.g. en-US -> en, fr-FR -> fr) and falls back for unsupported codes. */
export function normalizeLegacyLanguageCode(
  code: string | null | undefined,
  fallback: PlatformLanguageCode
): PlatformLanguageCode {
  if (!code) return fallback;
  return resolvePlatformLanguageCode(code) ?? fallback;
}

function validatePlatformLanguage(code: string, role: "native" | "target"): PlatformLanguageCode {
  const resolved = resolvePlatformLanguageCode(code);
  if (!resolved) {
    throw new ValidationError(`Unsupported ${role} language: "${code}"`);
  }
  return resolved;
}

/** Validates that a native language code is one of the 6 supported platform languages. */
export function validateNativeLanguage(code: string): NativeLanguageCode {
  return validatePlatformLanguage(code, "native");
}

/** Validates that a target language code is one of the 6 supported platform languages. */
export function validateTargetLanguage(code: string): TargetLanguageCode {
  return validatePlatformLanguage(code, "target");
}
