"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  ChevronDown,
  Eye,
  EyeOff,
  Key,
  Keyboard,
  Languages,
  Loader2,
  Minus,
  Plus,
  SlidersHorizontal,
  Type,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  DEFAULT_NATIVE_LANG,
  DEFAULT_TARGET_LANG,
  PLATFORM_LANGUAGE_OPTIONS,
  normalizeLegacyLanguageCode,
  type LanguageOption,
  type PlatformLanguageCode,
} from "../constants/languages";
import { notifyClientPreferencesChanged } from "../lib/client-preferences";

export type SettingsTab = "general" | "languages" | "typography" | "hotkeys" | "api";

interface SettingsHotkeyEntry {
  id: string;
  keys: readonly string[];
  alternateKeys?: readonly (readonly string[])[];
  action: string;
  description: string;
}

const SETTINGS_HOTKEY_REFERENCE: readonly SettingsHotkeyEntry[] = [
  {
    id: "play-pause",
    keys: ["Ctrl", "Space"],
    action: "Play / Pause",
    description: "Toggle video playback",
  },
  {
    id: "seek-step",
    keys: ["Ctrl", "Alt", "← / →"],
    action: "Rewind / Forward",
    description: "Seek video backward or forward by configured interval",
  },
  {
    id: "volume-step",
    keys: ["Ctrl", "Alt", "↑ / ↓"],
    action: "Volume Up / Down",
    description: "Adjust player volume by 10%",
  },
  {
    id: "add-expression",
    keys: ["Ctrl", "Alt", "Q"],
    action: "Add New Expression",
    description: "Open modal to add a new expression",
  },
  {
    id: "add-word",
    keys: ["Ctrl", "Alt", "E"],
    action: "Add New Word",
    description: "Open modal to add a new word",
  },
  {
    id: "quick-translate",
    keys: ["Alt", "T"],
    alternateKeys: [["Ctrl", "Alt", "T"]],
    action: "Quick Translate",
    description: "Toggle instant translation modal",
  },
  {
    id: "submit-sentence",
    keys: ["Enter"],
    action: "Submit Translation",
    description: "Submit typed sentence from typing bar to history",
  },
  {
    id: "hotkeys-reference",
    keys: ["?"],
    action: "Hotkeys Reference",
    description: "Toggle workspace keyboard shortcuts cheatsheet",
  },
];

export interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
}

type FontScale = "compact" | "default" | "large";
type FontPair = "modern" | "editorial" | "grotesk";
type ThemeOption = "dark" | "light" | "system";

const SEEK_STEPS = [3, 5, 10, 15];

function resolveEnabledLanguage(
  code: string | null | undefined,
  options: readonly LanguageOption[],
  fallback: PlatformLanguageCode
): PlatformLanguageCode {
  const normalized = normalizeLegacyLanguageCode(code, fallback);
  const match = options.find((option) => option.code === normalized && option.enabled);
  return match ? match.code : fallback;
}

export function SettingsModal({
  isOpen,
  onClose,
  initialTab = "general",
}: SettingsModalProps) {
  const { theme: currentTheme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const testKeyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (testKeyTimerRef.current) clearTimeout(testKeyTimerRef.current);
    };
  }, []);

  // General tab state
  const [seekInterval, setSeekInterval] = useState<number>(5);
  const [showIpa, setShowIpa] = useState<boolean>(true);
  const [themePreference, setThemePreference] = useState<ThemeOption>("system");

  // Languages tab state
  const [nativeLang, setNativeLang] = useState<PlatformLanguageCode>(DEFAULT_NATIVE_LANG);
  const [targetLang, setTargetLang] = useState<PlatformLanguageCode>(DEFAULT_TARGET_LANG);
  const [translationEngine, setTranslationEngine] = useState<"deepl" | "mymemory">("deepl");

  // Typography tab state
  const [fontScale, setFontScale] = useState<FontScale>("default");
  const [fontPair, setFontPair] = useState<FontPair>("modern");

  // API keys state
  const [youtubeKey, setYoutubeKey] = useState<string>("");
  const [deeplKey, setDeeplKey] = useState<string>("");
  const [groqKey, setGroqKey] = useState<string>("");
  const [geminiKey, setGeminiKey] = useState<string>("");

  // Key visibility toggles
  const [showYoutubeKey, setShowYoutubeKey] = useState(false);
  const [showDeeplKey, setShowDeeplKey] = useState(false);
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  // Load preferences from localStorage and database on open
  useEffect(() => {
    if (!isOpen) return;

    // Load local client preferences
    try {
      const storedSeek = localStorage.getItem("glosso_seek_interval");
      if (storedSeek) setSeekInterval(Number(storedSeek));

      const storedIpa = localStorage.getItem("glosso_show_ipa");
      if (storedIpa !== null) setShowIpa(storedIpa === "true");

      const storedNative = localStorage.getItem("glosso_native_lang");
      setNativeLang(
        resolveEnabledLanguage(storedNative, PLATFORM_LANGUAGE_OPTIONS, DEFAULT_NATIVE_LANG)
      );

      const storedTarget = localStorage.getItem("glosso_target_lang");
      setTargetLang(
        resolveEnabledLanguage(storedTarget, PLATFORM_LANGUAGE_OPTIONS, DEFAULT_TARGET_LANG)
      );

      const storedEngine = localStorage.getItem("glosso_translation_engine");
      if (storedEngine === "deepl" || storedEngine === "mymemory") {
        setTranslationEngine(storedEngine);
      }

      const storedScale = localStorage.getItem("glosso_font_scale");
      if (storedScale === "compact" || storedScale === "default" || storedScale === "large") {
        setFontScale(storedScale);
      }

      const storedPair = localStorage.getItem("glosso_font_pair");
      if (storedPair === "modern" || storedPair === "editorial" || storedPair === "grotesk") {
        setFontPair(storedPair);
      }
    } catch {
      // LocalStorage error fallback
    }

    if (currentTheme) {
      setThemePreference(currentTheme as ThemeOption);
    }

    // Fetch server settings from /api/settings
    let isCancelled = false;
    setIsLoading(true);
    apiClient
      .get<{
        settings?: {
          theme?: ThemeOption;
          nativeLang?: string;
          targetLang?: string;
          customYoutubeApiKey?: string | null;
          customDeeplApiKey?: string | null;
          customGroqApiKey?: string | null;
          customGeminiApiKey?: string | null;
        };
        theme?: ThemeOption;
        nativeLang?: string;
        targetLang?: string;
        customYoutubeApiKey?: string | null;
        customDeeplApiKey?: string | null;
        customGroqApiKey?: string | null;
        customGeminiApiKey?: string | null;
      }>("/api/settings")
      .then((res) => {
        if (isCancelled) return;
        const data = res.data.settings || res.data;
        if (data.theme) {
          setThemePreference(data.theme);
        }
        if (data.nativeLang) {
          const resolvedNative = resolveEnabledLanguage(
            data.nativeLang,
            PLATFORM_LANGUAGE_OPTIONS,
            DEFAULT_NATIVE_LANG
          );
          setNativeLang(resolvedNative);
          try {
            localStorage.setItem("glosso_native_lang", resolvedNative);
          } catch {
            // Ignore localStorage write errors
          }
        }
        if (data.targetLang) {
          const resolvedTarget = resolveEnabledLanguage(
            data.targetLang,
            PLATFORM_LANGUAGE_OPTIONS,
            DEFAULT_TARGET_LANG
          );
          setTargetLang(resolvedTarget);
          try {
            localStorage.setItem("glosso_target_lang", resolvedTarget);
          } catch {
            // Ignore localStorage write errors
          }
        }
        if (data.customYoutubeApiKey) setYoutubeKey(data.customYoutubeApiKey);
        if (data.customDeeplApiKey) setDeeplKey(data.customDeeplApiKey);
        if (data.customGroqApiKey) setGroqKey(data.customGroqApiKey);
        if (data.customGeminiApiKey) setGeminiKey(data.customGeminiApiKey);
      })
      .catch(() => {
        // Silently tolerate if settings couldn't be loaded (e.g. offline/mock)
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, currentTheme]);

  // Handle ESC key to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleStepSeek = (delta: number) => {
    const currentIndex = SEEK_STEPS.indexOf(seekInterval);
    const nextIndex = currentIndex + delta;
    if (nextIndex >= 0 && nextIndex < SEEK_STEPS.length) {
      setSeekInterval(SEEK_STEPS[nextIndex]);
    }
  };

  const handleTestKey = (name: string, keyVal: string) => {
    if (!keyVal.trim()) {
      toast.error(`Please enter a key for ${name} before testing.`);
      return;
    }
    toast.info(`Validating ${name} token format...`);
    if (testKeyTimerRef.current) clearTimeout(testKeyTimerRef.current);
    testKeyTimerRef.current = setTimeout(() => {
      if (keyVal.length < 15) {
        toast.error(`Key for ${name} appears too short.`);
      } else {
        toast.success(`${name} token appears valid.`);
      }
    }, 400);
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    const validatedNativeLang = resolveEnabledLanguage(
      nativeLang,
      PLATFORM_LANGUAGE_OPTIONS,
      DEFAULT_NATIVE_LANG
    );
    const validatedTargetLang = resolveEnabledLanguage(
      targetLang,
      PLATFORM_LANGUAGE_OPTIONS,
      DEFAULT_TARGET_LANG
    );

    try {
      // 1. Save client preferences to localStorage and notify active subscribers
      localStorage.setItem("glosso_seek_interval", String(seekInterval));
      localStorage.setItem("glosso_show_ipa", String(showIpa));
      localStorage.setItem("glosso_native_lang", validatedNativeLang);
      localStorage.setItem("glosso_target_lang", validatedTargetLang);
      localStorage.setItem("glosso_translation_engine", translationEngine);
      localStorage.setItem("glosso_font_scale", fontScale);
      localStorage.setItem("glosso_font_pair", fontPair);
      notifyClientPreferencesChanged();

      // 2. Sync theme preference
      setTheme(themePreference);

      // 3. Persist settings and API keys to /api/settings
      await apiClient.patch("/api/settings", {
        theme: themePreference,
        nativeLang: validatedNativeLang,
        targetLang: validatedTargetLang,
        customYoutubeApiKey: youtubeKey.trim() || null,
        customDeeplApiKey: deeplKey.trim() || null,
        customGroqApiKey: groqKey.trim() || null,
        customGeminiApiKey: geminiKey.trim() || null,
      });

      toast.success("Settings saved successfully");
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to save settings. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      id="settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-xs select-none md:select-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl h-[85vh] sm:h-[640px] max-h-[90vh] rounded-3xl border border-border bg-surface shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4 bg-surface-subtle/30 shrink-0">
          <div className="flex items-center gap-3">
            <h2
              id="settings-modal-title"
              className="font-heading font-extrabold text-base sm:text-lg text-text tracking-tight"
            >
              Settings
            </h2>
            {isLoading && (
              <Loader2 className="w-4 h-4 animate-spin text-brand" />
            )}
          </div>

          <button
            type="button"
            id="close-settings-modal-btn"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close Settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body: 2-Column Layout */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Left Column: Navigation Tabs */}
          <div className="w-full md:w-56 border-b md:border-b-0 md:border-r border-border bg-surface-subtle/20 p-2.5 sm:p-3 shrink-0 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto">
            {/* Tab 1: General */}
            <button
              type="button"
              data-settings-tab="general"
              onClick={() => setActiveTab("general")}
              className={cn(
                "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer shrink-0 md:shrink",
                activeTab === "general"
                  ? "bg-brand text-brand-fg shadow-xs"
                  : "text-text-muted hover:text-text hover:bg-surface"
              )}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span className="truncate">General</span>
            </button>

            {/* Tab 2: Languages */}
            <button
              type="button"
              data-settings-tab="languages"
              onClick={() => setActiveTab("languages")}
              className={cn(
                "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer shrink-0 md:shrink",
                activeTab === "languages"
                  ? "bg-brand text-brand-fg shadow-xs"
                  : "text-text-muted hover:text-text hover:bg-surface"
              )}
            >
              <Languages className="w-4 h-4 shrink-0" />
              <span className="truncate">Languages</span>
            </button>

            {/* Tab 3: Typography */}
            <button
              type="button"
              data-settings-tab="typography"
              onClick={() => setActiveTab("typography")}
              className={cn(
                "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer shrink-0 md:shrink",
                activeTab === "typography"
                  ? "bg-brand text-brand-fg shadow-xs"
                  : "text-text-muted hover:text-text hover:bg-surface"
              )}
            >
              <Type className="w-4 h-4 shrink-0" />
              <span className="truncate">Typography</span>
            </button>

            {/* Tab 4: Hotkeys */}
            <button
              type="button"
              data-settings-tab="hotkeys"
              onClick={() => setActiveTab("hotkeys")}
              className={cn(
                "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer shrink-0 md:shrink",
                activeTab === "hotkeys"
                  ? "bg-brand text-brand-fg shadow-xs"
                  : "text-text-muted hover:text-text hover:bg-surface"
              )}
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              <span className="truncate">Hotkeys</span>
            </button>

            {/* Tab 5: API Keys */}
            <button
              type="button"
              data-settings-tab="api"
              onClick={() => setActiveTab("api")}
              className={cn(
                "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer shrink-0 md:shrink",
                activeTab === "api"
                  ? "bg-brand text-brand-fg shadow-xs"
                  : "text-text-muted hover:text-text hover:bg-surface"
              )}
            >
              <Key className="w-4 h-4 shrink-0" />
              <span className="truncate">API Keys</span>
            </button>
          </div>

          {/* Right Column: Settings Panes */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-7 space-y-6">
            {/* ================================================================= */}
            {/* PANE 1: GENERAL                                                   */}
            {/* ================================================================= */}
            {activeTab === "general" && (
              <div id="settings-pane-general" className="settings-pane space-y-6">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">General Preferences</h3>
                  <p className="text-xs text-text-dim">
                    Configure studio video navigation, theme and vocabulary card preferences.
                  </p>
                </div>

                {/* Section 1.1: Video Seek Step */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">Video Seek Interval</h4>
                    <span
                      id="current-seek-badge"
                      className="px-2 py-0.5 rounded-md bg-brand/15 text-brand font-mono text-xs font-bold border border-brand/25"
                    >
                      {seekInterval}s
                    </span>
                  </div>
                  <p className="text-xs text-text-dim">Time skipped forward or backward when using player buttons.</p>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-bg border border-border/80 gap-3" id="video-seek-interval-group">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStepSeek(-1)}
                        className="stepper-btn w-8 h-8 rounded-lg bg-surface border border-border/70 hover:border-brand hover:text-brand flex items-center justify-center text-text-muted transition-colors cursor-pointer disabled:opacity-40"
                        aria-label="Decrease interval"
                        disabled={seekInterval <= SEEK_STEPS[0]}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <div className="px-3 py-1 rounded-lg bg-surface border border-border/60 min-w-[56px] text-center">
                        <span id="stepper-val" className="font-mono text-sm font-bold text-text">
                          {seekInterval}s
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStepSeek(1)}
                        className="stepper-btn w-8 h-8 rounded-lg bg-surface border border-border/70 hover:border-brand hover:text-brand flex items-center justify-center text-text-muted transition-colors cursor-pointer disabled:opacity-40"
                        aria-label="Increase interval"
                        disabled={seekInterval >= SEEK_STEPS[SEEK_STEPS.length - 1]}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {SEEK_STEPS.map((val) => (
                        <button
                          key={val}
                          type="button"
                          data-seek={val}
                          onClick={() => setSeekInterval(val)}
                          className={cn(
                            "seek-interval-btn px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer",
                            seekInterval === val
                              ? "active font-bold bg-brand text-brand-fg shadow-xs"
                              : "font-medium text-text-muted hover:text-text hover:bg-surface-hover"
                          )}
                        >
                          {val}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section 1.2: Vocabulary Cards Display (IPA) */}
                <div className="p-4 rounded-2xl bg-surface-subtle/30 border border-border/70 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="font-heading font-semibold text-xs text-text">
                      Show IPA Phonetic Transcriptions
                    </h4>
                    <p className="text-[11px] text-text-dim">
                      Displays symbols like [juːˈbɪk.wɪ.təs] in dictionary of words
                    </p>
                  </div>
                  <label className="glosso-switch relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      id="toggle-ipa"
                      checked={showIpa}
                      onChange={(e) => setShowIpa(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-6 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
                  </label>
                </div>

                {/* Section 1.3: Theme Preference */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <h4 className="font-heading font-semibold text-xs text-text">Theme Preference</h4>
                  <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-bg border border-border/80">
                    <button
                      type="button"
                      onClick={() => setThemePreference("dark")}
                      className={cn(
                        "py-2 px-3 rounded-lg text-xs transition-all text-center cursor-pointer",
                        themePreference === "dark"
                          ? "font-bold bg-brand text-brand-fg shadow-xs"
                          : "font-medium text-text-muted hover:text-text hover:bg-surface-hover"
                      )}
                    >
                      Dark
                    </button>
                    <button
                      type="button"
                      onClick={() => setThemePreference("light")}
                      className={cn(
                        "py-2 px-3 rounded-lg text-xs transition-all text-center cursor-pointer",
                        themePreference === "light"
                          ? "font-bold bg-brand text-brand-fg shadow-xs"
                          : "font-medium text-text-muted hover:text-text hover:bg-surface-hover"
                      )}
                    >
                      Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setThemePreference("system")}
                      className={cn(
                        "py-2 px-3 rounded-lg text-xs transition-all text-center cursor-pointer",
                        themePreference === "system"
                          ? "font-bold bg-brand text-brand-fg shadow-xs"
                          : "font-medium text-text-muted hover:text-text hover:bg-surface-hover"
                      )}
                    >
                      System
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* PANE 2: LANGUAGES & TRANSLATION                                   */}
            {/* ================================================================= */}
            {activeTab === "languages" && (
              <div id="settings-pane-languages" className="settings-pane space-y-6">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">Languages & Translation</h3>
                  <p className="text-xs text-text-dim">
                    Configure your native language, target study language, and translation engine.
                  </p>
                </div>

                {/* Section 2.1: Language Pair */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <h4 className="font-heading font-semibold text-xs text-text">Language Pair</h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Native Language */}
                    <div className="space-y-1.5">
                      <label htmlFor="settings-native-lang" className="block text-xs font-semibold text-text">
                        Native Language
                      </label>
                      <div className="relative">
                        <select
                          id="settings-native-lang"
                          name="nativeLang"
                          value={nativeLang}
                          onChange={(e) =>
                            setNativeLang(
                              resolveEnabledLanguage(
                                e.target.value,
                                PLATFORM_LANGUAGE_OPTIONS,
                                nativeLang
                              )
                            )
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-medium focus:outline-none focus:border-brand cursor-pointer appearance-none pr-8"
                        >
                          {PLATFORM_LANGUAGE_OPTIONS.map((option) => (
                            <option
                              key={option.code}
                              value={option.code}
                            >
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-text-dim absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Target Learning Language */}
                    <div className="space-y-1.5">
                      <label htmlFor="settings-target-lang" className="block text-xs font-semibold text-text">
                        Target Learning Language
                      </label>
                      <div className="relative">
                        <select
                          id="settings-target-lang"
                          name="targetLang"
                          value={targetLang}
                          onChange={(e) =>
                            setTargetLang(
                              resolveEnabledLanguage(
                                e.target.value,
                                PLATFORM_LANGUAGE_OPTIONS,
                                targetLang
                              )
                            )
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-medium focus:outline-none focus:border-brand cursor-pointer appearance-none pr-8"
                        >
                          {PLATFORM_LANGUAGE_OPTIONS.map((option) => (
                            <option
                              key={option.code}
                              value={option.code}
                            >
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-text-dim absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2.2: Translation Provider Engine */}
                <div className="p-3 rounded-xl bg-surface-subtle/25 border border-border/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h4 className="font-heading font-semibold text-xs text-text">Translation Engine</h4>
                    <p className="text-[11px] text-text-dim">Default service for word popovers and quick translations</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0" id="engine-options-group">
                    {/* DeepL */}
                    <label
                      onClick={() => setTranslationEngine("deepl")}
                      className={cn(
                        "engine-option-card h-8 box-border flex items-center gap-2 px-3 rounded-lg border cursor-pointer transition-all hover:bg-surface-hover",
                        translationEngine === "deepl"
                          ? "border-brand bg-brand/5"
                          : "border-border bg-bg"
                      )}
                    >
                      <input
                        type="radio"
                        name="translation-engine"
                        value="deepl"
                        checked={translationEngine === "deepl"}
                        onChange={() => setTranslationEngine("deepl")}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          "engine-dot w-2 h-2 rounded-full shrink-0",
                          translationEngine === "deepl" ? "bg-brand" : "bg-border"
                        )}
                      />
                      <span className="text-xs font-bold text-text">DeepL</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-brand/15 text-brand leading-none">
                        Recommended
                      </span>
                    </label>

                    {/* MyMemory */}
                    <label
                      onClick={() => setTranslationEngine("mymemory")}
                      className={cn(
                        "engine-option-card h-8 box-border flex items-center gap-2 px-3 rounded-lg border cursor-pointer transition-all hover:bg-surface-hover",
                        translationEngine === "mymemory"
                          ? "border-brand bg-brand/5"
                          : "border-border bg-bg"
                      )}
                    >
                      <input
                        type="radio"
                        name="translation-engine"
                        value="mymemory"
                        checked={translationEngine === "mymemory"}
                        onChange={() => setTranslationEngine("mymemory")}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          "engine-dot w-2 h-2 rounded-full shrink-0",
                          translationEngine === "mymemory" ? "bg-brand" : "bg-border"
                        )}
                      />
                      <span className="text-xs font-medium text-text-muted">MyMemory</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* PANE 3: TYPOGRAPHY                                                */}
            {/* ================================================================= */}
            {activeTab === "typography" && (
              <div id="settings-pane-typography" className="settings-pane space-y-6">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">Typography</h3>
                  <p className="text-xs text-text-dim">
                    Configure reading scale, font aesthetics, and preview text styling.
                  </p>
                </div>

                {/* Section 3.1: Interface Scale */}
                <div className="space-y-2 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <h4 className="font-heading font-semibold text-xs text-text">Studio Interface Scale</h4>
                  <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-bg border border-border/80" id="font-scale-group">
                    <button
                      type="button"
                      data-scale="compact"
                      onClick={() => setFontScale("compact")}
                      className={cn(
                        "py-2 px-3 rounded-lg text-xs transition-all text-center cursor-pointer",
                        fontScale === "compact"
                          ? "font-bold bg-brand text-brand-fg shadow-xs"
                          : "font-medium text-text-muted hover:text-text hover:bg-surface-hover"
                      )}
                    >
                      Compact (14px)
                    </button>
                    <button
                      type="button"
                      data-scale="default"
                      onClick={() => setFontScale("default")}
                      className={cn(
                        "py-2 px-3 rounded-lg text-xs transition-all text-center cursor-pointer",
                        fontScale === "default"
                          ? "font-bold bg-brand text-brand-fg shadow-xs"
                          : "font-medium text-text-muted hover:text-text hover:bg-surface-hover"
                      )}
                    >
                      Default (16px)
                    </button>
                    <button
                      type="button"
                      data-scale="large"
                      onClick={() => setFontScale("large")}
                      className={cn(
                        "py-2 px-3 rounded-lg text-xs transition-all text-center cursor-pointer",
                        fontScale === "large"
                          ? "font-bold bg-brand text-brand-fg shadow-xs"
                          : "font-medium text-text-muted hover:text-text hover:bg-surface-hover"
                      )}
                    >
                      Large (18px)
                    </button>
                  </div>
                </div>

                {/* Section 3.2: Font Pairing */}
                <div className="space-y-2 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <h4 className="font-heading font-semibold text-xs text-text">Font Family Pair</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" id="font-family-group">
                    <button
                      type="button"
                      data-font="modern"
                      onClick={() => setFontPair("modern")}
                      className={cn(
                        "font-pair-btn p-3 rounded-xl border text-left cursor-pointer transition-all",
                        fontPair === "modern"
                          ? "border-brand bg-brand/5"
                          : "border-border bg-bg hover:bg-surface-hover"
                      )}
                    >
                      <span className="block font-heading font-bold text-xs text-text">Plus Jakarta Sans</span>
                      <span className="block text-[11px] text-text-dim mt-0.5">Modern & Crisp</span>
                    </button>

                    <button
                      type="button"
                      data-font="editorial"
                      onClick={() => setFontPair("editorial")}
                      className={cn(
                        "font-pair-btn p-3 rounded-xl border text-left cursor-pointer transition-all",
                        fontPair === "editorial"
                          ? "border-brand bg-brand/5"
                          : "border-border bg-bg hover:bg-surface-hover"
                      )}
                    >
                      <span className="block font-serif font-bold text-xs text-text">Playfair Display</span>
                      <span className="block text-[11px] text-text-dim mt-0.5">Editorial Serif</span>
                    </button>

                    <button
                      type="button"
                      data-font="grotesk"
                      onClick={() => setFontPair("grotesk")}
                      className={cn(
                        "font-pair-btn p-3 rounded-xl border text-left cursor-pointer transition-all",
                        fontPair === "grotesk"
                          ? "border-brand bg-brand/5"
                          : "border-border bg-bg hover:bg-surface-hover"
                      )}
                    >
                      <span className="block font-mono font-bold text-xs text-text">Space Grotesk</span>
                      <span className="block text-[11px] text-text-dim mt-0.5">Neo-Grotesk Tech</span>
                    </button>
                  </div>
                </div>

                {/* Section 3.3: Real-Time Preview Box */}
                <div className="p-4 rounded-2xl border border-border bg-surface-subtle/40 space-y-2">
                  <h4 className="font-heading font-semibold text-xs text-text">Live Typography Preview</h4>
                  <p
                    id="typo-preview-sentence"
                    className={cn(
                      "font-semibold text-text leading-relaxed transition-all",
                      fontScale === "compact" && "text-xs",
                      fontScale === "default" && "text-sm",
                      fontScale === "large" && "text-base",
                      fontPair === "modern" && "font-sans",
                      fontPair === "editorial" && "font-serif",
                      fontPair === "grotesk" && "font-mono"
                    )}
                  >
                    &ldquo;Deep focus requires eliminating all digital interruptions during study.&rdquo;
                  </p>
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* PANE 4: HOTKEYS                                                   */}
            {/* ================================================================= */}
            {activeTab === "hotkeys" && (
              <div id="settings-pane-hotkeys" className="settings-pane space-y-5">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">Keyboard Shortcuts</h3>
                  <p className="text-xs text-text-dim">
                    Quick reference for workspace player controls, modals, and typing shortcuts.
                  </p>
                </div>

                <div className="space-y-2">
                  {SETTINGS_HOTKEY_REFERENCE.map((item) => (
                    <div
                      key={item.id}
                      data-hotkey-id={item.id}
                      className="flex items-center justify-between gap-4 p-3 rounded-xl bg-surface-subtle/30 border border-border/70"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-text">
                          {item.id === "seek-step"
                            ? `Rewind / Forward (${seekInterval}s)`
                            : item.action}
                        </div>
                        <div className="text-[11px] text-text-dim">{item.description}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                        {item.keys.map((key, kIdx) => (
                          <span key={`${item.id}-${key}`} className="flex items-center gap-1">
                            <kbd className="px-2 py-1 rounded-md bg-bg border border-border font-mono text-[11px] font-bold text-text shadow-2xs">
                              {key}
                            </kbd>
                            {kIdx < item.keys.length - 1 && (
                              <span className="text-xs text-text-dim">+</span>
                            )}
                          </span>
                        ))}
                        {item.alternateKeys?.map((altCombo, altIdx) => (
                          <span key={`${item.id}-alt-${altIdx}`} className="flex items-center gap-1">
                            <span className="text-xs text-text-dim mx-0.5">/</span>
                            {altCombo.map((key, kIdx) => (
                              <span key={`${item.id}-alt-${altIdx}-${key}`} className="flex items-center gap-1">
                                <kbd className="px-2 py-1 rounded-md bg-bg border border-border font-mono text-[11px] font-bold text-text shadow-2xs">
                                  {key}
                                </kbd>
                                {kIdx < altCombo.length - 1 && (
                                  <span className="text-xs text-text-dim">+</span>
                                )}
                              </span>
                            ))}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* PANE 5: API INTEGRATIONS                                          */}
            {/* ================================================================= */}
            {activeTab === "api" && (
              <div id="settings-pane-api" className="settings-pane space-y-6">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">API Keys & Integrations</h3>
                  <p className="text-xs text-text-dim">
                    Connect your private service tokens for YouTube Data API, DeepL, Groq and Gemini.
                  </p>
                </div>

                {/* Section 4.1: YouTube API */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">Video Source API</h4>
                    <span
                      className={cn(
                        "text-[10px] font-mono flex items-center gap-1",
                        youtubeKey
                          ? "text-status-strong"
                          : "text-text-dim"
                      )}
                    >
                      <span
                        className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          youtubeKey ? "bg-status-strong" : "bg-text-dim"
                        )}
                      />
                      {youtubeKey ? "Configured" : "System Default"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="api-youtube-key" className="text-xs font-semibold text-text">
                      YouTube Data API v3
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showYoutubeKey ? "text" : "password"}
                          id="api-youtube-key"
                          value={youtubeKey}
                          onChange={(e) => setYoutubeKey(e.target.value)}
                          placeholder="AIzaSy..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:border-brand pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowYoutubeKey((v) => !v)}
                          className="toggle-api-key-btn absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer p-1"
                          title="Show/Hide Key"
                        >
                          {showYoutubeKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTestKey("YouTube Data API", youtubeKey)}
                        className="btn-test-api h-10 px-4 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        Test
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section 4.2: DeepL API */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">Translation Engine API</h4>
                    <span
                      className={cn(
                        "text-[10px] font-mono flex items-center gap-1",
                        deeplKey
                          ? "text-status-strong"
                          : "text-text-dim"
                      )}
                    >
                      <span
                        className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          deeplKey ? "bg-status-strong" : "bg-text-dim"
                        )}
                      />
                      {deeplKey ? "Active" : "System Default"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="api-deepl-key" className="text-xs font-semibold text-text">
                      DeepL API Key
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showDeeplKey ? "text" : "password"}
                          id="api-deepl-key"
                          value={deeplKey}
                          onChange={(e) => setDeeplKey(e.target.value)}
                          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx:fx"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:border-brand pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowDeeplKey((v) => !v)}
                          className="toggle-api-key-btn absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer p-1"
                          title="Show/Hide Key"
                        >
                          {showDeeplKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTestKey("DeepL API", deeplKey)}
                        className="btn-test-api h-10 px-4 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        Test
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section 4.3: Groq API */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">Groq LLM Cascade API</h4>
                    <span
                      className={cn(
                        "text-[10px] font-mono flex items-center gap-1",
                        groqKey
                          ? "text-status-strong"
                          : "text-text-dim"
                      )}
                    >
                      <span
                        className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          groqKey ? "bg-status-strong" : "bg-text-dim"
                        )}
                      />
                      {groqKey ? "Custom" : "System Default"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="api-groq-key" className="text-xs font-semibold text-text">
                      Groq API Key
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showGroqKey ? "text" : "password"}
                          id="api-groq-key"
                          value={groqKey}
                          onChange={(e) => setGroqKey(e.target.value)}
                          placeholder="gsk_..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:border-brand pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowGroqKey((v) => !v)}
                          className="toggle-api-key-btn absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer p-1"
                          title="Show/Hide Key"
                        >
                          {showGroqKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTestKey("Groq API", groqKey)}
                        className="btn-test-api h-10 px-4 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        Test
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section 4.4: Google Gemini API */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">Google Gemini API</h4>
                    <span
                      className={cn(
                        "text-[10px] font-mono flex items-center gap-1",
                        geminiKey
                          ? "text-status-strong"
                          : "text-text-dim"
                      )}
                    >
                      <span
                        className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          geminiKey ? "bg-status-strong" : "bg-text-dim"
                        )}
                      />
                      {geminiKey ? "Custom" : "System Default"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="api-gemini-key" className="text-xs font-semibold text-text">
                      Gemini API Key
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showGeminiKey ? "text" : "password"}
                          id="api-gemini-key"
                          value={geminiKey}
                          onChange={(e) => setGeminiKey(e.target.value)}
                          placeholder="AIzaSy..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:border-brand pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowGeminiKey((v) => !v)}
                          className="toggle-api-key-btn absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer p-1"
                          title="Show/Hide Key"
                        >
                          {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTestKey("Gemini API", geminiKey)}
                        className="btn-test-api h-10 px-4 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        Test
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-border bg-surface-subtle/30 flex items-center justify-end gap-2.5 shrink-0">
          <Button
            type="button"
            id="cancel-settings-btn"
            variant="outline"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            id="save-settings-btn"
            disabled={isSaving}
            isLoading={isSaving}
            onClick={handleSaveChanges}
          >
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
