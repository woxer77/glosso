import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import { settingsService } from "@/modules/settings/server";

const patchSettingsSchema = z.object({
  theme: z.enum(["dark", "light", "system"]).optional(),
  nativeLang: z.string().min(1).optional(),
  targetLang: z.string().min(1).optional(),
  customYoutubeApiKey: z.string().nullable().optional(),
  customDeeplApiKey: z.string().nullable().optional(),
  customGroqApiKey: z.string().nullable().optional(),
  customGeminiApiKey: z.string().nullable().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    const settings = await settingsService.getSettings(session.userId);

    return NextResponse.json({ settings, ...settings }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    const body = await request.json().catch(() => ({}));

    const parsed = patchSettingsSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid settings payload", parsed.error.flatten());
    }

    const updated = await settingsService.updateSettings(session.userId, parsed.data);

    return NextResponse.json({ settings: updated, ...updated }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
