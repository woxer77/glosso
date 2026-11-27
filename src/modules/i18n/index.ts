export {
  INTERFACE_LANG_STORAGE_KEY,
  INTERFACE_LANGUAGE_MENU_ORDER,
  INTERFACE_LANGUAGE_OPTIONS,
  isSupportedPlatformLanguage,
  resolveEffectiveLocale,
  type InterfaceLanguageCode,
  type InterfaceLanguageMeta,
} from "./constants/languages";

export { enDictionary, type TranslationDictionary, type TranslationKey } from "./dictionaries/en";
export { ruDictionary } from "./dictionaries/ru";
export { ukDictionary } from "./dictionaries/uk";
export { esDictionary } from "./dictionaries/es";
export { deDictionary } from "./dictionaries/de";
export { frDictionary } from "./dictionaries/fr";

export { tCurrent, translateKey, useI18nStore, useTranslation } from "./store/i18n-store";
export { InterfaceLanguageMenu } from "./components/interface-language-menu";
