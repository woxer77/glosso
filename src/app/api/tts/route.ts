import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatErrorResponse, ValidationError } from "@/lib/errors";
import { requireSessionFromRequest } from "@/modules/auth/server";
import { getSettings } from "@/modules/settings/server";
import { synthesizeSpeechCascade } from "@/modules/tts/server";

const TTS_MAX_TEXT_LENGTH = 2000;

const ttsRequestSchema = z.object({
  text: z
    .string({ required_error: "Text is required" })
    .trim()
    .min(1, "Text cannot be empty")
    .max(
      TTS_MAX_TEXT_LENGTH,
      `Text must be ${TTS_MAX_TEXT_LENGTH} characters or fewer`
    ),
  lang: z.string().trim().min(1).max(32).optional(),
  voice: z.string().trim().min(1).max(64).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireSessionFromRequest(request);
    const rawBody = await request.json().catch(() => ({}));

    const parsed = ttsRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError("Invalid TTS request", parsed.error.flatten());
    }

    const settings = await getSettings(session.userId);
    const result = await synthesizeSpeechCascade({
      text: parsed.data.text,
      lang: parsed.data.lang ?? settings.targetLang,
      voice: parsed.data.voice,
      customGroqApiKey: settings.customGroqApiKey,
    });

    const bodyView = new Uint8Array(result.audioBuffer.length);
    bodyView.set(result.audioBuffer);

    return new NextResponse(bodyView, {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "X-TTS-Provider": result.provider,
        "Content-Length": String(result.audioBuffer.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const { status, body } = formatErrorResponse(error);
    return NextResponse.json(body, { status });
  }
}
