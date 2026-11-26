import { prisma } from "@/lib/prisma";
import { encrypt, decrypt } from "@/lib/encryption";
import { ValidationError } from "@/lib/errors";
import {
  DEFAULT_NATIVE_LANG,
  DEFAULT_TARGET_LANG,
  normalizeLegacyLanguageCode,
  validateNativeLanguage,
  validateTargetLanguage,
  type NativeLanguageCode,
  type TargetLanguageCode,
} from "../constants/languages";

export interface UserSettings {
  userId: string;
  theme: "dark" | "light" | "system";
  nativeLang: NativeLanguageCode | string;
  targetLang: TargetLanguageCode | string;
  customYoutubeApiKey?: string | null;
  customDeeplApiKey?: string | null;
  customGroqApiKey?: string | null;
  customGeminiApiKey?: string | null;
}

export interface SettingsService {
  getSettings(userId: string): Promise<UserSettings>;
  updateSettings(userId: string, patch: Partial<UserSettings>): Promise<UserSettings>;
}

function safeDecrypt(val: string | null | undefined): string | null {
  if (!val) return null;
  try {
    return decrypt(val);
  } catch {
    return null;
  }
}

function mapRecordToUserSettings(record: {
  userId: string;
  theme: string;
  nativeLang: string;
  targetLang: string;
  customYoutubeApiKey: string | null;
  customDeeplApiKey: string | null;
  customGroqApiKey: string | null;
  customGeminiApiKey: string | null;
}): UserSettings {
  return {
    userId: record.userId,
    theme: record.theme as "dark" | "light" | "system",
    nativeLang: normalizeLegacyLanguageCode(record.nativeLang, DEFAULT_NATIVE_LANG),
    targetLang: normalizeLegacyLanguageCode(record.targetLang, DEFAULT_TARGET_LANG),
    customYoutubeApiKey: safeDecrypt(record.customYoutubeApiKey),
    customDeeplApiKey: safeDecrypt(record.customDeeplApiKey),
    customGroqApiKey: safeDecrypt(record.customGroqApiKey),
    customGeminiApiKey: safeDecrypt(record.customGeminiApiKey),
  };
}

export class DefaultSettingsService implements SettingsService {
  async getSettings(userId: string): Promise<UserSettings> {
    if (!userId) {
      throw new ValidationError("User ID is required");
    }

    let record = await prisma.userSettings.findUnique({
      where: { userId },
    });

    if (!record) {
      record = await prisma.userSettings.create({
        data: {
          userId,
          theme: "system",
          nativeLang: DEFAULT_NATIVE_LANG,
          targetLang: DEFAULT_TARGET_LANG,
        },
      });
    }

    return mapRecordToUserSettings(record);
  }

  async updateSettings(
    userId: string,
    patch: Partial<UserSettings>
  ): Promise<UserSettings> {
    if (!userId) {
      throw new ValidationError("User ID is required");
    }

    const updatePayload: {
      theme?: "dark" | "light" | "system";
      nativeLang?: string;
      targetLang?: string;
      customYoutubeApiKey?: string | null;
      customDeeplApiKey?: string | null;
      customGroqApiKey?: string | null;
      customGeminiApiKey?: string | null;
    } = {};

    if (patch.theme !== undefined) {
      updatePayload.theme = patch.theme;
    }

    if (patch.nativeLang !== undefined) {
      updatePayload.nativeLang = validateNativeLanguage(patch.nativeLang);
    }

    if (patch.targetLang !== undefined) {
      updatePayload.targetLang = validateTargetLanguage(patch.targetLang);
    }

    if (patch.customYoutubeApiKey !== undefined) {
      updatePayload.customYoutubeApiKey = patch.customYoutubeApiKey?.trim()
        ? encrypt(patch.customYoutubeApiKey.trim())
        : null;
    }

    if (patch.customDeeplApiKey !== undefined) {
      updatePayload.customDeeplApiKey = patch.customDeeplApiKey?.trim()
        ? encrypt(patch.customDeeplApiKey.trim())
        : null;
    }

    if (patch.customGroqApiKey !== undefined) {
      updatePayload.customGroqApiKey = patch.customGroqApiKey?.trim()
        ? encrypt(patch.customGroqApiKey.trim())
        : null;
    }

    if (patch.customGeminiApiKey !== undefined) {
      updatePayload.customGeminiApiKey = patch.customGeminiApiKey?.trim()
        ? encrypt(patch.customGeminiApiKey.trim())
        : null;
    }

    const record = await prisma.userSettings.upsert({
      where: { userId },
      update: updatePayload,
      create: {
        userId,
        theme: updatePayload.theme ?? "system",
        nativeLang: updatePayload.nativeLang ?? DEFAULT_NATIVE_LANG,
        targetLang: updatePayload.targetLang ?? DEFAULT_TARGET_LANG,
        customYoutubeApiKey: updatePayload.customYoutubeApiKey ?? null,
        customDeeplApiKey: updatePayload.customDeeplApiKey ?? null,
        customGroqApiKey: updatePayload.customGroqApiKey ?? null,
        customGeminiApiKey: updatePayload.customGeminiApiKey ?? null,
      },
    });

    return mapRecordToUserSettings(record);
  }
}

export const settingsService = new DefaultSettingsService();
export const getSettings = (userId: string) => settingsService.getSettings(userId);
export const updateSettings = (userId: string, patch: Partial<UserSettings>) =>
  settingsService.updateSettings(userId, patch);
