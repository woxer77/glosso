import { env } from "@/lib/env";
import { ExternalServiceError, ValidationError } from "@/lib/errors";

export type TranslationProviderPreference = "auto" | "deepl" | "mymemory";

export interface TranslateService {
  translateText(
    text: string,
    targetLang?: string,
    customKey?: string,
    providerPreference?: TranslationProviderPreference,
    sourceLang?: string
  ): Promise<{
    translatedText: string;
    sourceLang: string;
    provider: "deepl" | "mymemory";
  }>;
}

export interface DeepLResponse {
  translations?: Array<{
    detected_source_language: string;
    text: string;
  }>;
  message?: string;
}

export interface MyMemoryResponse {
  responseData?: {
    translatedText?: string;
    match?: number;
  };
  responseStatus?: number;
  responseDetails?: string;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, dec) => {
      try {
        return String.fromCharCode(Number(dec));
      } catch {
        return _;
      }
    });
}

export function normalizeDeepLTargetLang(targetLang: string): string {
  const upper = targetLang.trim().toUpperCase();
  if (upper === "EN" || upper === "EN-US") {
    return "EN-US";
  }
  if (upper === "EN-UK" || upper === "EN-GB") {
    return "EN-GB";
  }
  if (upper === "FR" || upper.startsWith("FR-")) {
    return "FR";
  }
  return upper;
}

export function normalizeDeepLSourceLang(sourceLang: string): string {
  return normalizeBaseLangCode(sourceLang).toUpperCase();
}

export function normalizeBaseLangCode(code: string): string {
  const lower = code.trim().toLowerCase();
  if (lower === "en-us" || lower === "en-uk" || lower === "en-gb") {
    return "en";
  }
  return lower.split("-")[0] || "en";
}

export function resolveTranslationLanguagePair(
  text: string,
  targetLang?: string,
  sourceLang?: string
): { sourceLang: string; targetLang: string } {
  const isCyrillic = /[а-яёіїєґ]/i.test(text);
  const resolvedTarget = (targetLang?.trim() || (isCyrillic ? "en" : "ru")).toLowerCase();
  const targetBase = normalizeBaseLangCode(resolvedTarget);

  if (sourceLang?.trim()) {
    const sourceBase = normalizeBaseLangCode(sourceLang);
    if (sourceBase !== targetBase) {
      return { sourceLang: sourceBase, targetLang: resolvedTarget };
    }
  }

  const resolvedSource = targetBase === "en" ? "ru" : "en";
  return { sourceLang: resolvedSource, targetLang: resolvedTarget };
}

export class DefaultTranslateService implements TranslateService {
  private readonly defaultTimeoutMs = 5000;

  async translateText(
    text: string,
    targetLang?: string,
    customKey?: string,
    providerPreference: TranslationProviderPreference = "auto",
    sourceLang?: string
  ): Promise<{
    translatedText: string;
    sourceLang: string;
    provider: "deepl" | "mymemory";
  }> {
    const trimmedText = text?.trim();
    if (!trimmedText) {
      throw new ValidationError("Text is required for translation");
    }

    const { sourceLang: resolvedSource, targetLang: resolvedTarget } =
      resolveTranslationLanguagePair(trimmedText, targetLang, sourceLang);

    // Direct MyMemory translation if explicitly selected
    if (providerPreference === "mymemory") {
      return await this.translateWithMyMemory(trimmedText, resolvedSource, resolvedTarget);
    }

    // 1. Попытка перевода через DeepL API (при auto или deepl)
    let deeplKey = customKey?.trim();
    if (!deeplKey) {
      try {
        deeplKey = env.DEEPL_API_KEY;
      } catch {
        deeplKey = process.env.DEEPL_API_KEY;
      }
    }

    if (deeplKey) {
      try {
        const deeplResult = await this.translateWithDeepL(
          trimmedText,
          resolvedTarget,
          deeplKey,
          sourceLang?.trim() ? resolvedSource : undefined
        );
        return deeplResult;
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        console.warn(
          `[TranslateService] DeepL translation failed (${msg}). Falling back to MyMemory API.`
        );
      }
    } else {
      console.warn(
        "[TranslateService] No DeepL API key provided. Falling back to MyMemory API."
      );
    }

    // 2. Fallback на MyMemory API
    return await this.translateWithMyMemory(trimmedText, resolvedSource, resolvedTarget);
  }

  private async translateWithDeepL(
    text: string,
    targetLang: string,
    apiKey: string,
    sourceLang?: string
  ): Promise<{
    translatedText: string;
    sourceLang: string;
    provider: "deepl";
  }> {
    const isFreePlan = apiKey.endsWith(":fx");
    const endpoint = isFreePlan
      ? "https://api-free.deepl.com/v2/translate"
      : "https://api.deepl.com/v2/translate";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.defaultTimeoutMs);

    try {
      const requestBody: {
        text: string[];
        target_lang: string;
        source_lang?: string;
      } = {
        text: [text],
        target_lang: normalizeDeepLTargetLang(targetLang),
      };
      if (sourceLang) {
        requestBody.source_lang = normalizeDeepLSourceLang(sourceLang);
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `DeepL-Auth-Key ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text().catch(() => "");
        throw new Error(`DeepL API responded with status ${response.status}: ${errorBody}`);
      }

      const data = (await response.json()) as DeepLResponse;
      const translation = data.translations?.[0];

      if (!translation || typeof translation.text !== "string") {
        throw new Error("DeepL API response missing translations payload");
      }

      return {
        translatedText: translation.text,
        sourceLang: (translation.detected_source_language || "").toLowerCase(),
        provider: "deepl",
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async translateWithMyMemory(
    text: string,
    sourceLang: string,
    targetLang: string
  ): Promise<{
    translatedText: string;
    sourceLang: string;
    provider: "mymemory";
  }> {
    const normalizedSource = normalizeBaseLangCode(sourceLang);
    const normalizedTarget = normalizeBaseLangCode(targetLang);
    const langpair = `${normalizedSource}|${normalizedTarget}`;
    const url = new URL("https://api.mymemory.translated.net/get");
    url.searchParams.set("q", text);
    url.searchParams.set("langpair", langpair);

    let email = "";
    try {
      email = env.MYMEMORY_EMAIL || "";
    } catch {
      email = process.env.MYMEMORY_EMAIL || "";
    }

    if (email && email.trim()) {
      url.searchParams.set("de", email.trim());
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    try {
      const response = await fetch(url.toString(), {
        method: "GET",
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => "");
        throw new ExternalServiceError(
          "MyMemory",
          `HTTP ${response.status}: ${errorText}`
        );
      }

      const data = (await response.json()) as MyMemoryResponse;

      if (data.responseStatus !== 200 || !data.responseData?.translatedText) {
        throw new ExternalServiceError(
          "MyMemory",
          data.responseDetails || "MyMemory translation returned no result"
        );
      }

      const rawText = data.responseData.translatedText;
      if (rawText.startsWith("MYMEMORY WARNING:")) {
        throw new ExternalServiceError("MyMemory", rawText);
      }

      return {
        translatedText: decodeHtmlEntities(rawText),
        sourceLang: sourceLang.toLowerCase(),
        provider: "mymemory",
      };
    } catch (error) {
      if (error instanceof ExternalServiceError) {
        throw error;
      }
      const msg = error instanceof Error ? error.message : String(error);
      throw new ExternalServiceError("MyMemory", msg);
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

export const translateService = new DefaultTranslateService();
