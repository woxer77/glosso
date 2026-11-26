export {
  SettingsModal,
  type SettingsModalProps,
  type SettingsTab,
} from "./components/settings-modal";
export {
  CLIENT_PREFERENCES_EVENT,
  DEFAULT_CLIENT_PREFERENCES,
  readClientPreferences,
  notifyClientPreferencesChanged,
  useClientPreferences,
  type ClientPreferences,
  type TranslationEnginePreference,
} from "./lib/client-preferences";
export {
  settingsService,
  DefaultSettingsService,
  getSettings,
  updateSettings,
  type SettingsService,
  type UserSettings,
} from "./services/settings-service";
export {
  DEFAULT_NATIVE_LANG,
  DEFAULT_TARGET_LANG,
  PLATFORM_LANGUAGE_OPTIONS,
  NATIVE_LANGUAGE_OPTIONS,
  TARGET_LANGUAGE_OPTIONS,
  normalizeLegacyLanguageCode,
  type LanguageOption,
  type PlatformLanguageCode,
  type NativeLanguageCode,
  type TargetLanguageCode,
} from "./constants/languages";
