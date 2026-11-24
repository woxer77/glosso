import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { formatErrorResponse, UnauthorizedError, ValidationError } from "@/lib/errors";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";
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

async function extractSessionToken(request: NextRequest): Promise<string | null> {
  const cookieValue = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieValue) {
    return cookieValue;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      return token;
    }
  } catch {
    // cookies() may throw outside Next.js request lifecycle
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return null;
}

export async function GET(request: NextRequest) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
    const settings = await settingsService.getSettings(session.userId);

    return NextResponse.json({ settings, ...settings }, { status: 200 });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = await extractSessionToken(request);
    if (!token) {
      throw new UnauthorizedError("Authentication required");
    }

    const session = await verifySessionToken(token);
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
