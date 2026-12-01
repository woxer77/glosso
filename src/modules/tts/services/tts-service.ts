import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import "@/lib/env";
import { TtsUnavailableError, ValidationError } from "@/lib/errors";
import type { TtsSynthesisInput, TtsSynthesisResult } from "../types/tts";

export const GROQ_TTS_MODEL = "canopylabs/orpheus-v1-english";
export const GROQ_TTS_DEFAULT_VOICE = "troy";
export const GROQ_TTS_VOICES = [
  "troy",
  "diana",
  "autumn",
  "austin",
  "daniel",
  "hannah",
] as const;
export const GROQ_TTS_MAX_TEXT_LENGTH = 200;
export const EDGE_TTS_OUTPUT_FORMAT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;

const GROQ_TTS_URL = "https://api.groq.com/openai/v1/audio/speech";
const GROQ_TTS_TIMEOUT_MS = 6000;
const EDGE_TTS_TIMEOUT_MS = 8000;
const GROQ_VOICE_SET = new Set<string>(GROQ_TTS_VOICES);

const EDGE_VOICE_BY_BASE_LANG: Record<string, string> = {
  en: "en-US-AriaNeural",
  es: "es-ES-ElviraNeural",
  ru: "ru-RU-SvetlanaNeural",
  uk: "uk-UA-PolinaNeural",
  de: "de-DE-KatjaNeural",
  fr: "fr-FR-DeniseNeural",
};

function isEnglishLanguage(lang: string): boolean {
  const normalized = lang.trim().toLowerCase();
  return normalized === "en" || normalized.startsWith("en-") || normalized.startsWith("en_");
}

function resolveGroqVoice(voice?: string): string {
  const normalized = voice?.trim().toLowerCase();
  if (normalized && GROQ_VOICE_SET.has(normalized)) {
    return normalized;
  }
  return GROQ_TTS_DEFAULT_VOICE;
}

function resolveEdgeVoice(lang?: string): string {
  const normalized = lang?.trim().toLowerCase() ?? "en";
  if (normalized === "en-gb" || normalized === "en-uk") {
    return "en-GB-SoniaNeural";
  }
  const baseLang = normalized.split(/[-_]/)[0] || "en";
  return EDGE_VOICE_BY_BASE_LANG[baseLang] ?? EDGE_VOICE_BY_BASE_LANG.en;
}

export async function synthesizeWithGroq(
  text: string,
  voice?: string,
  customGroqApiKey?: string | null
): Promise<Buffer> {
  const trimmedText = text?.trim();
  if (!trimmedText) {
    throw new ValidationError("Text to synthesize cannot be empty");
  }
  if (trimmedText.length > GROQ_TTS_MAX_TEXT_LENGTH) {
    throw new Error(
      `Groq TTS supports up to ${GROQ_TTS_MAX_TEXT_LENGTH} characters per request`
    );
  }

  const apiKey = (customGroqApiKey?.trim() || process.env.GROQ_API_KEY?.trim()) ?? "";
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing");
  }

  const response = await fetch(GROQ_TTS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_TTS_MODEL,
      input: trimmedText,
      voice: resolveGroqVoice(voice),
      response_format: "wav",
    }),
    signal: AbortSignal.timeout(GROQ_TTS_TIMEOUT_MS),
  });

  // Groq may send Content-Type: audio/wav even on 500 JSON error responses, so check res.ok explicitly
  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `Groq TTS failed with HTTP ${response.status}${errorBody ? `: ${errorBody.slice(0, 200)}` : ""}`
    );
  }

  const audioBuffer = Buffer.from(await response.arrayBuffer());
  if (audioBuffer.length === 0) {
    throw new Error("Groq TTS returned an empty audio buffer");
  }

  return audioBuffer;
}

export async function synthesizeWithEdgeTts(
  text: string,
  lang?: string
): Promise<Buffer> {
  const trimmedText = text?.trim();
  if (!trimmedText) {
    throw new ValidationError("Text to synthesize cannot be empty");
  }

  const voiceName = resolveEdgeVoice(lang);
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: EDGE_TTS_TIMEOUT_MS,
    synthesisTimeoutMs: EDGE_TTS_TIMEOUT_MS,
  });

  try {
    await tts.setMetadata(voiceName, EDGE_TTS_OUTPUT_FORMAT);
    const { audioStream } = tts.toStream(trimmedText);
    const chunks: Buffer[] = [];

    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    const audioBuffer = Buffer.concat(chunks);
    if (audioBuffer.length === 0) {
      throw new Error("Edge TTS returned an empty audio stream");
    }

    return audioBuffer;
  } finally {
    tts.close();
  }
}

export async function synthesizeSpeechCascade(
  input: TtsSynthesisInput & { customGroqApiKey?: string | null }
): Promise<TtsSynthesisResult> {
  const trimmedText = input.text?.trim();
  if (!trimmedText) {
    throw new ValidationError("Text to synthesize cannot be empty");
  }

  const normalizedLang = input.lang?.trim() || "en";
  const errors: string[] = [];

  if (isEnglishLanguage(normalizedLang) && trimmedText.length <= GROQ_TTS_MAX_TEXT_LENGTH) {
    try {
      const audioBuffer = await synthesizeWithGroq(
        trimmedText,
        input.voice,
        input.customGroqApiKey
      );
      return {
        audioBuffer,
        contentType: "audio/wav",
        provider: "groq",
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`[groq]: ${message}`);
    }
  }

  try {
    const audioBuffer = await synthesizeWithEdgeTts(trimmedText, normalizedLang);
    return {
      audioBuffer,
      contentType: "audio/mpeg",
      provider: "edge",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    errors.push(`[edge]: ${message}`);
  }

  throw new TtsUnavailableError(
    `All TTS providers failed. Errors: ${errors.join("; ")}`
  );
}
