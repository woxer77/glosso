import {
  DEFAULT_TARGET_LANG,
  PLATFORM_LANGUAGE_OPTIONS,
  normalizeLegacyLanguageCode,
} from "@/modules/settings";

export type VocabularyAudioSource = "audio_url" | "groq" | "edge" | "speech_synthesis";

export interface PlayVocabularyAudioOptions {
  text: string;
  audioUrl?: string | null;
  lang?: string;
}

const TARGET_LANG_STORAGE_KEY = "glosso_target_lang";
const SPEECH_LOCALE_BY_CODE = new Map(
  PLATFORM_LANGUAGE_OPTIONS.map((option) => [option.code, option.speechLocale])
);

let activeAudioElement: HTMLAudioElement | null = null;

function getSpeechSynthesisApi(): {
  synth?: SpeechSynthesis;
  UtteranceCtor?: typeof SpeechSynthesisUtterance;
} {
  const win = typeof window !== "undefined" ? window : undefined;
  const globalObj = typeof globalThis !== "undefined" ? globalThis : undefined;
  const synth =
    win?.speechSynthesis ??
    (globalObj as { speechSynthesis?: SpeechSynthesis } | undefined)?.speechSynthesis;
  const UtteranceCtor =
    win?.SpeechSynthesisUtterance ??
    (globalObj as { SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance } | undefined)
      ?.SpeechSynthesisUtterance;

  return { synth, UtteranceCtor };
}

export function stopActiveVocabularyAudio(): void {
  if (activeAudioElement) {
    activeAudioElement.pause?.();
    activeAudioElement = null;
  }

  const { synth } = getSpeechSynthesisApi();
  synth?.cancel?.();
}

export function resolveSpeechLocale(lang?: string): string {
  if (!lang?.trim()) return "en-US";
  const trimmed = lang.trim().toLowerCase();
  if (trimmed === "en-uk" || trimmed === "en-gb") {
    return "en-GB";
  }

  const normalized = normalizeLegacyLanguageCode(lang, DEFAULT_TARGET_LANG);
  return SPEECH_LOCALE_BY_CODE.get(normalized) ?? "en-US";
}

export function readStoredTargetLang(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage?.getItem(TARGET_LANG_STORAGE_KEY)?.trim() || null;
  } catch {
    return null;
  }
}

async function playAudioSource(src: string, onDispose?: () => void): Promise<void> {
  if (typeof Audio !== "function") {
    onDispose?.();
    throw new Error("Audio playback is unavailable in this environment");
  }

  stopActiveVocabularyAudio();

  const audio = new Audio(src);
  activeAudioElement = audio;

  let disposed = false;
  const disposeOnce = () => {
    if (disposed) return;
    disposed = true;
    if (activeAudioElement === audio) {
      activeAudioElement = null;
    }
    onDispose?.();
  };

  audio.addEventListener?.("ended", disposeOnce, { once: true });

  await new Promise<void>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      audio.removeEventListener?.("error", handleError);
      audio.removeEventListener?.("playing", handlePlaying);
    };

    const settleSuccess = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    const settleFailure = (err: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      disposeOnce();
      reject(err instanceof Error ? err : new Error("Audio playback failed"));
    };

    const handleError = () => {
      settleFailure(new Error("Audio element failed to load source"));
    };

    const handlePlaying = () => {
      settleSuccess();
    };

    audio.addEventListener?.("error", handleError, { once: true });
    audio.addEventListener?.("playing", handlePlaying, { once: true });

    try {
      Promise.resolve(audio.play())
        .then(() => {
          // Resolve once playback starts so simple Audio mocks without 'playing' events never hang
          settleSuccess();
        })
        .catch((err) => {
          settleFailure(err);
        });
    } catch (err) {
      settleFailure(err);
    }
  });
}

function resolveTtsProviderFromResponse(response: Response): "groq" | "edge" {
  const providerHeader = response.headers.get("X-TTS-Provider")?.trim().toLowerCase();
  if (providerHeader === "groq") return "groq";
  if (providerHeader === "edge") return "edge";

  const contentType = response.headers.get("Content-Type")?.trim().toLowerCase() ?? "";
  return contentType.includes("wav") ? "groq" : "edge";
}

function playWithSpeechSynthesis(text: string, lang?: string): "speech_synthesis" {
  const { synth, UtteranceCtor } = getSpeechSynthesisApi();
  if (!synth || typeof synth.speak !== "function" || typeof UtteranceCtor !== "function") {
    throw new Error("Speech synthesis is not supported in this browser");
  }

  stopActiveVocabularyAudio();

  const utterance = new UtteranceCtor(text);
  utterance.lang = resolveSpeechLocale(lang);

  let synthError: unknown = null;
  utterance.onerror = (event: unknown) => {
    synthError = event;
  };

  synth.speak(utterance);

  if (synthError) {
    throw new Error("Speech synthesis playback failed");
  }

  return "speech_synthesis";
}

export async function playVocabularyAudio(
  options: PlayVocabularyAudioOptions
): Promise<"audio_url" | "groq" | "edge" | "speech_synthesis"> {
  const trimmedAudioUrl = options.audioUrl?.trim();
  if (trimmedAudioUrl) {
    try {
      await playAudioSource(trimmedAudioUrl);
      return "audio_url";
    } catch {
      // Fall back to server TTS when the saved audio URL cannot be loaded or played
    }
  }

  const trimmedText = options.text.trim();
  if (!trimmedText) {
    throw new Error("Text is required for vocabulary audio playback");
  }

  const normalizedLang = options.lang?.trim();

  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: trimmedText,
        ...(normalizedLang ? { lang: normalizedLang } : {}),
      }),
    });

    if (!response.ok) {
      throw new Error(`TTS request failed with HTTP ${response.status}`);
    }

    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      throw new Error("TTS response returned an empty audio payload");
    }

    if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
      throw new Error("Object URL creation is unavailable");
    }

    const objectUrl = URL.createObjectURL(blob);
    await playAudioSource(objectUrl, () => {
      if (typeof URL.revokeObjectURL === "function") {
        URL.revokeObjectURL(objectUrl);
      }
    });

    return resolveTtsProviderFromResponse(response);
  } catch {
    // Fall back to browser speech synthesis when server TTS fails or is unavailable
  }

  return playWithSpeechSynthesis(trimmedText, normalizedLang);
}
