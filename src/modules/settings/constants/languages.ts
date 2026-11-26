import { ValidationError } from "@/lib/errors";

export type PlatformLanguageCode = "en" | "es" | "ru" | "uk" | "de";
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
] as const;

export const NATIVE_LANGUAGE_OPTIONS = PLATFORM_LANGUAGE_OPTIONS;
export const TARGET_LANGUAGE_OPTIONS = PLATFORM_LANGUAGE_OPTIONS;

const LEGACY_ENGLISH_CODES = new Set(["en", "en-us", "en-uk", "en-gb"]);

/** Normalizes legacy DB codes (en-US/en-UK/en-GB -> en) and falls back for unsupported codes. */
export function normalizeLegacyLanguageCode(
  code: string | null | undefined,
  fallback: PlatformLanguageCode
): PlatformLanguageCode {
  if (!code) return fallback;
  const normalized = code.trim().toLowerCase();
  if (LEGACY_ENGLISH_CODES.has(normalized)) {
    return "en";
  }
  const match = PLATFORM_LANGUAGE_OPTIONS.find((option) => option.code === normalized);
  return match ? match.code : fallback;
}

function validatePlatformLanguage(code: string, role: "native" | "target"): PlatformLanguageCode {
  const normalized = code.trim().toLowerCase();
  if (LEGACY_ENGLISH_CODES.has(normalized)) {
    return "en";
  }
  const match = PLATFORM_LANGUAGE_OPTIONS.find((option) => option.code === normalized);
  if (!match) {
    throw new ValidationError(`Unsupported ${role} language: "${code}"`);
  }
  return match.code;
}

/** Validates that a native language code is one of the 5 supported platform languages. */
export function validateNativeLanguage(code: string): NativeLanguageCode {
  return validatePlatformLanguage(code, "native");
}

/** Validates that a target language code is one of the 5 supported platform languages. */
export function validateTargetLanguage(code: string): TargetLanguageCode {
  return validatePlatformLanguage(code, "target");
}
