"use client";

import { useEffect, useState } from "react";

export type TranslationEnginePreference = "deepl" | "mymemory";

export interface ClientPreferences {
  seekInterval: number;
  showIpa: boolean;
  translationEngine: TranslationEnginePreference;
}

export const CLIENT_PREFERENCES_EVENT = "glosso:preferences-changed";

export const DEFAULT_CLIENT_PREFERENCES: ClientPreferences = {
  seekInterval: 5,
  showIpa: true,
  translationEngine: "deepl",
};

const VALID_SEEK_INTERVALS = new Set([3, 5, 10, 15]);

export function readClientPreferences(): ClientPreferences {
  if (typeof window === "undefined" || !window.localStorage) {
    return DEFAULT_CLIENT_PREFERENCES;
  }

  try {
    const rawSeek = window.localStorage.getItem("glosso_seek_interval");
    const parsedSeek = rawSeek ? Number(rawSeek) : NaN;
    const seekInterval = VALID_SEEK_INTERVALS.has(parsedSeek)
      ? parsedSeek
      : DEFAULT_CLIENT_PREFERENCES.seekInterval;

    const rawIpa = window.localStorage.getItem("glosso_show_ipa");
    const showIpa =
      rawIpa === null ? DEFAULT_CLIENT_PREFERENCES.showIpa : rawIpa === "true";

    const rawEngine = window.localStorage.getItem("glosso_translation_engine");
    const translationEngine: TranslationEnginePreference =
      rawEngine === "mymemory" || rawEngine === "deepl"
        ? rawEngine
        : DEFAULT_CLIENT_PREFERENCES.translationEngine;

    return {
      seekInterval,
      showIpa,
      translationEngine,
    };
  } catch {
    return DEFAULT_CLIENT_PREFERENCES;
  }
}

export function notifyClientPreferencesChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CLIENT_PREFERENCES_EVENT));
}

export function useClientPreferences(): ClientPreferences {
  const [preferences, setPreferences] = useState<ClientPreferences>(
    DEFAULT_CLIENT_PREFERENCES
  );

  useEffect(() => {
    const sync = () => {
      setPreferences(readClientPreferences());
    };

    sync();

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === "glosso_seek_interval" ||
        event.key === "glosso_show_ipa" ||
        event.key === "glosso_translation_engine"
      ) {
        sync();
      }
    };

    window.addEventListener(CLIENT_PREFERENCES_EVENT, sync);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(CLIENT_PREFERENCES_EVENT, sync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return preferences;
}
