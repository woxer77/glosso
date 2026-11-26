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
  validateNativeLanguage,
  validateTargetLanguage,
  type LanguageOption,
  type PlatformLanguageCode,
  type NativeLanguageCode,
  type TargetLanguageCode,
} from "./constants/languages";
