import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { translateService } from "@/modules/translate/services/translate-service";

const translateRequestSchema = z.object({
  text: z.string({ required_error: "Text is required" }).trim().min(1, "Text cannot be empty"),
  targetLang: z.string().trim().optional(),
  customKey: z.string().trim().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    const parsed = translateRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid translation request", parsed.error.flatten());
    }

    const { text, targetLang, customKey } = parsed.data;

    const result = await translateService.translateText(text, targetLang, customKey);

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
