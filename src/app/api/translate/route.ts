import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import {
  normalizeBaseLangCode,
  translateService,
} from "@/modules/translate/services/translate-service";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/modules/auth/server";
import { getSettings } from "@/modules/settings/server";

const translateRequestSchema = z.object({
  text: z.string({ required_error: "Text is required" }).trim().min(1, "Text cannot be empty"),
  targetLang: z.string().trim().optional(),
  sourceLang: z.string().trim().optional(),
  customKey: z.string().trim().optional(),
  provider: z.enum(["auto", "deepl", "mymemory"]).optional(),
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    const parsed = translateRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid translation request", parsed.error.flatten());
    }

    let { text, targetLang, sourceLang, customKey, provider } = parsed.data;

    const token = await extractSessionToken(request);
    if (token) {
      try {
        const session = await verifySessionToken(token);
        const settings = await getSettings(session.userId);
        if (!customKey && settings.customDeeplApiKey) {
          customKey = settings.customDeeplApiKey;
        }

        const nativeBase = normalizeBaseLangCode(settings.nativeLang);
        const studyBase = normalizeBaseLangCode(settings.targetLang);

        if (!targetLang) {
          if ((nativeBase === "ru" || nativeBase === "uk") && /[а-яёіїєґ]/i.test(text)) {
            targetLang = settings.targetLang;
            sourceLang = sourceLang || settings.nativeLang;
          } else {
            targetLang = settings.nativeLang;
            sourceLang = sourceLang || settings.targetLang;
          }
        } else if (!sourceLang) {
          const requestedBase = normalizeBaseLangCode(targetLang);
          sourceLang = requestedBase === studyBase ? settings.nativeLang : settings.targetLang;
        }
      } catch {
        // ignore invalid or expired session token
      }
    }

    const result = await translateService.translateText(
      text,
      targetLang,
      customKey,
      provider,
      sourceLang
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          translatedText: result.translatedText,
          sourceLang: result.sourceLang,
          provider: result.provider,
        },
        translatedText: result.translatedText,
        sourceLang: result.sourceLang,
        provider: result.provider,
      },
      { status: 200 }
    );
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
