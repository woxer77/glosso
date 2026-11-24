import { prisma } from "@/lib/prisma";
import { encrypt, decrypt } from "@/lib/encryption";
import { ValidationError } from "@/lib/errors";

export interface UserSettings {
  userId: string;
  theme: "dark" | "light" | "system";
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
        },
      });
    }

    return {
      userId: record.userId,
      theme: record.theme as "dark" | "light" | "system",
      customYoutubeApiKey: safeDecrypt(record.customYoutubeApiKey),
      customDeeplApiKey: safeDecrypt(record.customDeeplApiKey),
      customGroqApiKey: safeDecrypt(record.customGroqApiKey),
      customGeminiApiKey: safeDecrypt(record.customGeminiApiKey),
    };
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
      customYoutubeApiKey?: string | null;
      customDeeplApiKey?: string | null;
      customGroqApiKey?: string | null;
      customGeminiApiKey?: string | null;
    } = {};

    if (patch.theme !== undefined) {
      updatePayload.theme = patch.theme;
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
        customYoutubeApiKey: updatePayload.customYoutubeApiKey ?? null,
        customDeeplApiKey: updatePayload.customDeeplApiKey ?? null,
        customGroqApiKey: updatePayload.customGroqApiKey ?? null,
        customGeminiApiKey: updatePayload.customGeminiApiKey ?? null,
      },
    });

    return {
      userId: record.userId,
      theme: record.theme as "dark" | "light" | "system",
      customYoutubeApiKey: safeDecrypt(record.customYoutubeApiKey),
      customDeeplApiKey: safeDecrypt(record.customDeeplApiKey),
      customGroqApiKey: safeDecrypt(record.customGroqApiKey),
      customGeminiApiKey: safeDecrypt(record.customGeminiApiKey),
    };
  }
}

export const settingsService = new DefaultSettingsService();
export const getSettings = (userId: string) => settingsService.getSettings(userId);
export const updateSettings = (userId: string, patch: Partial<UserSettings>) =>
  settingsService.updateSettings(userId, patch);
