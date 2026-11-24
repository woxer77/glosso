export { SettingsModal, type SettingsModalProps } from "./components/settings-modal";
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
  NATIVE_LANGUAGE_OPTIONS,
  TARGET_LANGUAGE_OPTIONS,
  type LanguageOption,
  type NativeLanguageCode,
  type TargetLanguageCode,
} from "./constants/languages";
