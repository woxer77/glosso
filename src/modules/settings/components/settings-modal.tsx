'use client';

import { useEffect, useRef, useState } from 'react';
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
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useBackdropClose } from '@/hooks/use-backdrop-close';
import { apiClient, getApiErrorMessage } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useTranslation, type TranslationKey } from '@/modules/i18n';
import {
  DEFAULT_NATIVE_LANG,
  DEFAULT_TARGET_LANG,
  PLATFORM_LANGUAGE_OPTIONS,
  normalizeLegacyLanguageCode,
  type LanguageOption,
  type PlatformLanguageCode
} from '../constants/languages';
import { notifyClientPreferencesChanged } from '../lib/client-preferences';
import { PersonalApiKeySection } from './personal-api-key-section';

export type SettingsTab = 'general' | 'languages' | 'hotkeys' | 'api';

interface SettingsHotkeyEntry {
  id: string;
  keys: readonly string[];
  alternateKeys?: readonly (readonly string[])[];
  actionKey: TranslationKey;
  descriptionKey: TranslationKey;
}

const SETTINGS_HOTKEY_REFERENCE: readonly SettingsHotkeyEntry[] = [
  {
    id: 'play-pause',
    keys: ['Ctrl', 'Space'],
    actionKey: 'hotkeys.playPause',
    descriptionKey: 'hotkeys.playPauseDesc'
  },
  {
    id: 'seek-step',
    keys: ['Ctrl', 'Alt', '← / →'],
    actionKey: 'hotkeys.seekStep',
    descriptionKey: 'hotkeys.seekStepDesc'
  },
  {
    id: 'volume-step',
    keys: ['Ctrl', 'Alt', '↑ / ↓'],
    actionKey: 'hotkeys.volumeStep',
    descriptionKey: 'hotkeys.volumeStepDesc'
  },
  {
    id: 'add-expression',
    keys: ['Ctrl', 'Alt', 'Q'],
    actionKey: 'hotkeys.addExpression',
    descriptionKey: 'hotkeys.addExpressionDesc'
  },
  {
    id: 'add-word',
    keys: ['Ctrl', 'Alt', 'E'],
    actionKey: 'hotkeys.addWord',
    descriptionKey: 'hotkeys.addWordDesc'
  },
  {
    id: 'quick-translate',
    keys: ['Alt', 'T'],
    alternateKeys: [['Ctrl', 'Alt', 'T']],
    actionKey: 'hotkeys.quickTranslate',
    descriptionKey: 'hotkeys.quickTranslateDesc'
  },
  {
    id: 'notes',
    keys: ['Alt', 'N'],
    alternateKeys: [['Ctrl', 'Alt', 'N']],
    actionKey: 'hotkeys.notes',
    descriptionKey: 'hotkeys.notesDesc'
  },
  {
    id: 'submit-sentence',
    keys: ['Enter'],
    actionKey: 'hotkeys.submitSentence',
    descriptionKey: 'hotkeys.submitSentenceDesc'
  },
  {
    id: 'hotkeys-reference',
    keys: ['?'],
    actionKey: 'hotkeys.reference',
    descriptionKey: 'hotkeys.referenceDesc'
  }
];

export interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
}

const SEEK_STEPS = [3, 5, 10, 15];

function resolveEnabledLanguage(
  code: string | null | undefined,
  options: readonly LanguageOption[],
  fallback: PlatformLanguageCode
): PlatformLanguageCode {
  const normalized = normalizeLegacyLanguageCode(code, fallback);
  const match = options.find(option => option.code === normalized && option.enabled);
  return match ? match.code : fallback;
}

export function SettingsModal({ isOpen, onClose, initialTab = 'general' }: SettingsModalProps) {
  const { t } = useTranslation();
  const backdropProps = useBackdropClose(onClose);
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

  // Languages tab state
  const [nativeLang, setNativeLang] = useState<PlatformLanguageCode>(DEFAULT_NATIVE_LANG);
  const [targetLang, setTargetLang] = useState<PlatformLanguageCode>(DEFAULT_TARGET_LANG);
  const [translationEngine, setTranslationEngine] = useState<'deepl' | 'mymemory'>('deepl');

  // API keys state
  const [youtubeKey, setYoutubeKey] = useState<string>('');
  const [deeplKey, setDeeplKey] = useState<string>('');
  const [groqKey, setGroqKey] = useState<string>('');
  const [geminiKey, setGeminiKey] = useState<string>('');
  const [hasPersonalApiKey, setHasPersonalApiKey] = useState(false);
  const [personalApiKeyPrefix, setPersonalApiKeyPrefix] = useState<string | null>(null);
  const [generatedPersonalApiKey, setGeneratedPersonalApiKey] = useState<string | null>(null);
  const [isGeneratingPersonalKey, setIsGeneratingPersonalKey] = useState(false);
  const [isRevokingPersonalKey, setIsRevokingPersonalKey] = useState(false);
  const personalKeyMutationEpochRef = useRef(0);

  // Key visibility toggles
  const [showYoutubeKey, setShowYoutubeKey] = useState(false);
  const [showDeeplKey, setShowDeeplKey] = useState(false);
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  // Load preferences from localStorage and database on open
  useEffect(() => {
    if (!isOpen) {
      setGeneratedPersonalApiKey(null);
      return;
    }

    // Load local client preferences
    try {
      const storedSeek = localStorage.getItem('glosso_seek_interval');
      if (storedSeek) setSeekInterval(Number(storedSeek));

      const storedIpa = localStorage.getItem('glosso_show_ipa');
      if (storedIpa !== null) setShowIpa(storedIpa === 'true');

      const storedNative = localStorage.getItem('glosso_native_lang');
      setNativeLang(
        resolveEnabledLanguage(storedNative, PLATFORM_LANGUAGE_OPTIONS, DEFAULT_NATIVE_LANG)
      );

      const storedTarget = localStorage.getItem('glosso_target_lang');
      setTargetLang(
        resolveEnabledLanguage(storedTarget, PLATFORM_LANGUAGE_OPTIONS, DEFAULT_TARGET_LANG)
      );

      const storedEngine = localStorage.getItem('glosso_translation_engine');
      if (storedEngine === 'deepl' || storedEngine === 'mymemory') {
        setTranslationEngine(storedEngine);
      }
    } catch {
      // LocalStorage error fallback
    }

    // Fetch server settings from /api/settings
    let isCancelled = false;
    const loadEpoch = personalKeyMutationEpochRef.current;
    setIsLoading(true);
    apiClient
      .get<{
        settings?: {
          nativeLang?: string;
          targetLang?: string;
          customYoutubeApiKey?: string | null;
          customDeeplApiKey?: string | null;
          customGroqApiKey?: string | null;
          customGeminiApiKey?: string | null;
          hasPersonalApiKey?: boolean;
          personalApiKeyPrefix?: string | null;
        };
        nativeLang?: string;
        targetLang?: string;
        customYoutubeApiKey?: string | null;
        customDeeplApiKey?: string | null;
        customGroqApiKey?: string | null;
        customGeminiApiKey?: string | null;
        hasPersonalApiKey?: boolean;
        personalApiKeyPrefix?: string | null;
      }>('/api/settings')
      .then(res => {
        if (isCancelled) return;
        const data = res.data.settings || res.data;
        if (data.nativeLang) {
          const resolvedNative = resolveEnabledLanguage(
            data.nativeLang,
            PLATFORM_LANGUAGE_OPTIONS,
            DEFAULT_NATIVE_LANG
          );
          setNativeLang(resolvedNative);
          try {
            localStorage.setItem('glosso_native_lang', resolvedNative);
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
            localStorage.setItem('glosso_target_lang', resolvedTarget);
          } catch {
            // Ignore localStorage write errors
          }
        }
        if (data.customYoutubeApiKey) setYoutubeKey(data.customYoutubeApiKey);
        if (data.customDeeplApiKey) setDeeplKey(data.customDeeplApiKey);
        if (data.customGroqApiKey) setGroqKey(data.customGroqApiKey);
        if (data.customGeminiApiKey) setGeminiKey(data.customGeminiApiKey);
        if (personalKeyMutationEpochRef.current === loadEpoch) {
          setHasPersonalApiKey(Boolean(data.hasPersonalApiKey));
          setPersonalApiKeyPrefix(data.personalApiKeyPrefix ?? null);
        }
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
  }, [isOpen]);

  // Handle ESC key to close modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
      toast.error(t('settings.toastEnterKey', { name }));
      return;
    }
    toast.info(t('settings.toastValidatingKey', { name }));
    if (testKeyTimerRef.current) clearTimeout(testKeyTimerRef.current);
    testKeyTimerRef.current = setTimeout(() => {
      if (keyVal.length < 15) {
        toast.error(t('settings.toastKeyTooShort', { name }));
      } else {
        toast.success(t('settings.toastKeyValid', { name }));
      }
    }, 400);
  };

  const handleGeneratePersonalApiKey = async () => {
    if (isLoading) return;
    personalKeyMutationEpochRef.current += 1;
    setIsGeneratingPersonalKey(true);
    try {
      const res = await apiClient.post<{
        apiKey: string;
        prefix: string;
        hasPersonalApiKey: boolean;
      }>('/api/settings/api-key');
      setGeneratedPersonalApiKey(res.data.apiKey);
      setHasPersonalApiKey(true);
      setPersonalApiKeyPrefix(res.data.prefix);
      toast.success(t('settings.personalApiGeneratedToast'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.personalApiActionFailed')));
    } finally {
      setIsGeneratingPersonalKey(false);
    }
  };

  const handleRevokePersonalApiKey = async () => {
    if (isLoading) return;
    personalKeyMutationEpochRef.current += 1;
    setIsRevokingPersonalKey(true);
    try {
      await apiClient.delete('/api/settings/api-key');
      setGeneratedPersonalApiKey(null);
      setHasPersonalApiKey(false);
      setPersonalApiKeyPrefix(null);
      toast.success(t('settings.personalApiRevokedToast'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.personalApiActionFailed')));
    } finally {
      setIsRevokingPersonalKey(false);
    }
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
      localStorage.setItem('glosso_seek_interval', String(seekInterval));
      localStorage.setItem('glosso_show_ipa', String(showIpa));
      localStorage.setItem('glosso_native_lang', validatedNativeLang);
      localStorage.setItem('glosso_target_lang', validatedTargetLang);
      localStorage.setItem('glosso_translation_engine', translationEngine);
      notifyClientPreferencesChanged();

      // 2. Persist settings and API keys to /api/settings
      await apiClient.patch('/api/settings', {
        nativeLang: validatedNativeLang,
        targetLang: validatedTargetLang,
        customYoutubeApiKey: youtubeKey.trim() || null,
        customDeeplApiKey: deeplKey.trim() || null,
        customGroqApiKey: groqKey.trim() || null,
        customGeminiApiKey: geminiKey.trim() || null
      });

      toast.success(t('settings.toastSaved'));
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('settings.toastSaveFailed')));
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
      {...backdropProps}
    >
      <div className="relative w-full max-w-3xl h-[85vh] sm:h-[640px] max-h-[90vh] rounded-3xl border border-border bg-surface shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4 bg-surface-subtle/30 shrink-0">
          <div className="flex items-center gap-3">
            <h2
              id="settings-modal-title"
              className="font-heading font-extrabold text-base sm:text-lg text-text tracking-tight"
            >
              {t('settings.title')}
            </h2>
            {isLoading && <Loader2 className="w-4 h-4 animate-spin text-brand" />}
          </div>

          <button
            type="button"
            id="close-settings-modal-btn"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer"
            aria-label={t('settings.closeAria')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body: 2-Column Layout */}
        <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
          {/* Left Column: Navigation Tabs */}
          <div className="w-14 sm:w-44 md:w-52 border-r border-border bg-surface-subtle/20 p-1.5 sm:p-2.5 md:p-3 shrink-0 flex flex-col gap-1.5 overflow-y-auto">
            {/* Tab 1: General */}
            <button
              type="button"
              data-settings-tab="general"
              onClick={() => setActiveTab('general')}
              title={t('settings.tabGeneral')}
              aria-label={t('settings.tabGeneral')}
              className={cn(
                'w-full flex items-center justify-center sm:justify-start gap-2 sm:gap-2.5 md:gap-3 px-2 sm:px-3 md:px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer',
                activeTab === 'general'
                  ? 'bg-brand text-brand-fg shadow-xs'
                  : 'text-text-muted hover:text-text hover:bg-surface'
              )}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline truncate">{t('settings.tabGeneral')}</span>
            </button>

            {/* Tab 2: Languages */}
            <button
              type="button"
              data-settings-tab="languages"
              onClick={() => setActiveTab('languages')}
              title={t('settings.tabLanguages')}
              aria-label={t('settings.tabLanguages')}
              className={cn(
                'w-full flex items-center justify-center sm:justify-start gap-2 sm:gap-2.5 md:gap-3 px-2 sm:px-3 md:px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer',
                activeTab === 'languages'
                  ? 'bg-brand text-brand-fg shadow-xs'
                  : 'text-text-muted hover:text-text hover:bg-surface'
              )}
            >
              <Languages className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline truncate">{t('settings.tabLanguages')}</span>
            </button>

            {/* Tab 3: Hotkeys */}
            <button
              type="button"
              data-settings-tab="hotkeys"
              onClick={() => setActiveTab('hotkeys')}
              title={t('settings.tabHotkeys')}
              aria-label={t('settings.tabHotkeys')}
              className={cn(
                'w-full flex items-center justify-center sm:justify-start gap-2 sm:gap-2.5 md:gap-3 px-2 sm:px-3 md:px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer',
                activeTab === 'hotkeys'
                  ? 'bg-brand text-brand-fg shadow-xs'
                  : 'text-text-muted hover:text-text hover:bg-surface'
              )}
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline truncate">{t('settings.tabHotkeys')}</span>
            </button>

            {/* Tab 4: API Keys */}
            <button
              type="button"
              data-settings-tab="api"
              onClick={() => setActiveTab('api')}
              title={t('settings.tabApi')}
              aria-label={t('settings.tabApi')}
              className={cn(
                'w-full flex items-center justify-center sm:justify-start gap-2 sm:gap-2.5 md:gap-3 px-2 sm:px-3 md:px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer',
                activeTab === 'api'
                  ? 'bg-brand text-brand-fg shadow-xs'
                  : 'text-text-muted hover:text-text hover:bg-surface'
              )}
            >
              <Key className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline truncate">{t('settings.tabApi')}</span>
            </button>
          </div>

          {/* Right Column: Settings Panes */}
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-5 sm:space-y-6">
            {/* ================================================================= */}
            {/* PANE 1: GENERAL                                                   */}
            {/* ================================================================= */}
            {activeTab === 'general' && (
              <div id="settings-pane-general" className="settings-pane space-y-6">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">
                    {t('settings.generalTitle')}
                  </h3>
                  <p className="text-xs text-text-dim">{t('settings.generalSubtitle')}</p>
                </div>

                {/* Section 1.1: Video Seek Step */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">
                      {t('settings.seekIntervalTitle')}
                    </h4>
                    <span
                      id="current-seek-badge"
                      className="px-2 py-0.5 rounded-md bg-brand/15 text-brand font-mono text-xs font-bold border border-brand/25"
                    >
                      {seekInterval}s
                    </span>
                  </div>
                  <p className="text-xs text-text-dim">{t('settings.seekIntervalDesc')}</p>

                  <div
                    className="flex flex-col min-[420px]:flex-row items-stretch min-[420px]:items-center justify-between p-2 rounded-xl bg-bg border border-border/80 gap-2.5 min-[420px]:gap-3"
                    id="video-seek-interval-group"
                  >
                    <div className="flex items-center gap-1.5 justify-center min-[420px]:justify-start">
                      <button
                        type="button"
                        onClick={() => handleStepSeek(-1)}
                        className="stepper-btn w-8 h-8 rounded-lg bg-surface border border-border/70 hover:border-brand hover:text-brand flex items-center justify-center text-text-muted transition-colors cursor-pointer disabled:opacity-40"
                        aria-label={t('settings.decreaseInterval')}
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
                        aria-label={t('settings.increaseInterval')}
                        disabled={seekInterval >= SEEK_STEPS[SEEK_STEPS.length - 1]}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1 justify-center min-[420px]:justify-end flex-wrap">
                      {SEEK_STEPS.map(val => (
                        <button
                          key={val}
                          type="button"
                          data-seek={val}
                          onClick={() => setSeekInterval(val)}
                          className={cn(
                            'seek-interval-btn px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer',
                            seekInterval === val
                              ? 'active font-bold bg-brand text-brand-fg shadow-xs'
                              : 'font-medium text-text-muted hover:text-text hover:bg-surface-hover'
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
                      {t('settings.showIpaTitle')}
                    </h4>
                    <p className="text-[11px] text-text-dim">{t('settings.showIpaDesc')}</p>
                  </div>
                  <label className="glosso-switch relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      id="toggle-ipa"
                      checked={showIpa}
                      onChange={e => setShowIpa(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-6 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
                  </label>
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* PANE 2: LANGUAGES & TRANSLATION                                   */}
            {/* ================================================================= */}
            {activeTab === 'languages' && (
              <div id="settings-pane-languages" className="settings-pane space-y-6">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">
                    {t('settings.languagesTitle')}
                  </h3>
                  <p className="text-xs text-text-dim">{t('settings.languagesSubtitle')}</p>
                </div>

                {/* Section 2.1: Language Pair */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <h4 className="font-heading font-semibold text-xs text-text">
                    {t('settings.languagePair')}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Native Language */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-native-lang"
                        className="block text-xs font-semibold text-text"
                      >
                        {t('settings.nativeLanguage')}
                      </label>
                      <div className="relative">
                        <select
                          id="settings-native-lang"
                          name="nativeLang"
                          value={nativeLang}
                          onChange={e =>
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
                          {PLATFORM_LANGUAGE_OPTIONS.map(option => (
                            <option key={option.code} value={option.code}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-text-dim absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Target Learning Language */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-target-lang"
                        className="block text-xs font-semibold text-text"
                      >
                        {t('settings.targetLanguage')}
                      </label>
                      <div className="relative">
                        <select
                          id="settings-target-lang"
                          name="targetLang"
                          value={targetLang}
                          onChange={e =>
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
                          {PLATFORM_LANGUAGE_OPTIONS.map(option => (
                            <option key={option.code} value={option.code}>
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
                    <h4 className="font-heading font-semibold text-xs text-text">
                      {t('settings.translationEngine')}
                    </h4>
                    <p className="text-[11px] text-text-dim">
                      {t('settings.translationEngineDesc')}
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-2 shrink-0 flex-wrap"
                    id="engine-options-group"
                  >
                    {/* DeepL */}
                    <label
                      onClick={() => setTranslationEngine('deepl')}
                      className={cn(
                        'engine-option-card h-8 box-border flex items-center gap-2 px-3 rounded-lg border cursor-pointer transition-all hover:bg-surface-hover',
                        translationEngine === 'deepl'
                          ? 'border-brand bg-brand/5'
                          : 'border-border bg-bg'
                      )}
                    >
                      <input
                        type="radio"
                        name="translation-engine"
                        value="deepl"
                        checked={translationEngine === 'deepl'}
                        onChange={() => setTranslationEngine('deepl')}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          'engine-dot w-2 h-2 rounded-full shrink-0',
                          translationEngine === 'deepl' ? 'bg-brand' : 'bg-border'
                        )}
                      />
                      <span className="text-xs font-bold text-text">DeepL</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-brand/15 text-brand leading-none">
                        {t('settings.recommended')}
                      </span>
                    </label>

                    {/* MyMemory */}
                    <label
                      onClick={() => setTranslationEngine('mymemory')}
                      className={cn(
                        'engine-option-card h-8 box-border flex items-center gap-2 px-3 rounded-lg border cursor-pointer transition-all hover:bg-surface-hover',
                        translationEngine === 'mymemory'
                          ? 'border-brand bg-brand/5'
                          : 'border-border bg-bg'
                      )}
                    >
                      <input
                        type="radio"
                        name="translation-engine"
                        value="mymemory"
                        checked={translationEngine === 'mymemory'}
                        onChange={() => setTranslationEngine('mymemory')}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          'engine-dot w-2 h-2 rounded-full shrink-0',
                          translationEngine === 'mymemory' ? 'bg-brand' : 'bg-border'
                        )}
                      />
                      <span className="text-xs font-medium text-text-muted">MyMemory</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* PANE 3: HOTKEYS                                                   */}
            {/* ================================================================= */}
            {activeTab === 'hotkeys' && (
              <div id="settings-pane-hotkeys" className="settings-pane space-y-5">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">
                    {t('settings.hotkeysTitle')}
                  </h3>
                  <p className="text-xs text-text-dim">{t('settings.hotkeysSubtitle')}</p>
                </div>

                <div className="space-y-2">
                  {SETTINGS_HOTKEY_REFERENCE.map(item => (
                    <div
                      key={item.id}
                      data-hotkey-id={item.id}
                      className="flex items-center justify-between flex-wrap gap-4 p-3 rounded-xl bg-surface-subtle/30 border border-border/70"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-text">
                          {item.id === 'seek-step'
                            ? t('hotkeys.seekStepWithInterval', { seconds: seekInterval })
                            : t(item.actionKey)}
                        </div>
                        <div className="text-[11px] text-text-dim">{t(item.descriptionKey)}</div>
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
                          <span
                            key={`${item.id}-alt-${altIdx}`}
                            className="flex items-center gap-1"
                          >
                            <span className="text-xs text-text-dim mx-0.5">/</span>
                            {altCombo.map((key, kIdx) => (
                              <span
                                key={`${item.id}-alt-${altIdx}-${key}`}
                                className="flex items-center gap-1"
                              >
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
            {/* PANE 4: API INTEGRATIONS                                          */}
            {/* ================================================================= */}
            {activeTab === 'api' && (
              <div id="settings-pane-api" className="settings-pane space-y-6">
                <div>
                  <h3 className="font-heading font-bold text-sm text-text">
                    {t('settings.apiTitle')}
                  </h3>
                  <p className="text-xs text-text-dim">{t('settings.apiSubtitle')}</p>
                </div>

                {/* Section 4.0: Personal Glosso API Key */}
                <PersonalApiKeySection
                  hasPersonalApiKey={hasPersonalApiKey}
                  personalApiKeyPrefix={personalApiKeyPrefix}
                  generatedApiKey={generatedPersonalApiKey}
                  isLoading={isLoading}
                  isGenerating={isGeneratingPersonalKey}
                  isRevoking={isRevokingPersonalKey}
                  onGenerate={handleGeneratePersonalApiKey}
                  onRevoke={handleRevokePersonalApiKey}
                />

                {/* Section 4.1: YouTube API */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">
                      {t('settings.videoSourceApi')}
                    </h4>
                    <span
                      className={cn(
                        'text-[10px] font-mono flex items-center gap-1',
                        youtubeKey ? 'text-status-strong' : 'text-text-dim'
                      )}
                    >
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          youtubeKey ? 'bg-status-strong' : 'bg-text-dim'
                        )}
                      />
                      {youtubeKey ? t('settings.statusConfigured') : t('settings.statusDefault')}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="api-youtube-key" className="text-xs font-semibold text-text">
                      {t('settings.youtubeKeyLabel')}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showYoutubeKey ? 'text' : 'password'}
                          id="api-youtube-key"
                          value={youtubeKey}
                          onChange={e => setYoutubeKey(e.target.value)}
                          placeholder="AIzaSy..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:border-brand pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowYoutubeKey(v => !v)}
                          className="toggle-api-key-btn absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer p-1"
                          title={t('settings.showHideKey')}
                        >
                          {showYoutubeKey ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTestKey('YouTube Data API', youtubeKey)}
                        className="btn-test-api h-10 px-4 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        {t('common.test')}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section 4.2: DeepL API */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">
                      {t('settings.translationEngineApi')}
                    </h4>
                    <span
                      className={cn(
                        'text-[10px] font-mono flex items-center gap-1',
                        deeplKey ? 'text-status-strong' : 'text-text-dim'
                      )}
                    >
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          deeplKey ? 'bg-status-strong' : 'bg-text-dim'
                        )}
                      />
                      {deeplKey ? t('settings.statusActive') : t('settings.statusDefault')}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="api-deepl-key" className="text-xs font-semibold text-text">
                      {t('settings.deeplKeyLabel')}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showDeeplKey ? 'text' : 'password'}
                          id="api-deepl-key"
                          value={deeplKey}
                          onChange={e => setDeeplKey(e.target.value)}
                          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx:fx"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:border-brand pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowDeeplKey(v => !v)}
                          className="toggle-api-key-btn absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer p-1"
                          title={t('settings.showHideKey')}
                        >
                          {showDeeplKey ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTestKey('DeepL API', deeplKey)}
                        className="btn-test-api h-10 px-4 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        {t('common.test')}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section 4.3: Groq API */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">
                      {t('settings.groqApiTitle')}
                    </h4>
                    <span
                      className={cn(
                        'text-[10px] font-mono flex items-center gap-1',
                        groqKey ? 'text-status-strong' : 'text-text-dim'
                      )}
                    >
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          groqKey ? 'bg-status-strong' : 'bg-text-dim'
                        )}
                      />
                      {groqKey ? t('settings.statusCustom') : t('settings.statusDefault')}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="api-groq-key" className="text-xs font-semibold text-text">
                      {t('settings.groqKeyLabel')}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showGroqKey ? 'text' : 'password'}
                          id="api-groq-key"
                          value={groqKey}
                          onChange={e => setGroqKey(e.target.value)}
                          placeholder="gsk_..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:border-brand pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowGroqKey(v => !v)}
                          className="toggle-api-key-btn absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer p-1"
                          title={t('settings.showHideKey')}
                        >
                          {showGroqKey ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTestKey('Groq API', groqKey)}
                        className="btn-test-api h-10 px-4 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        {t('common.test')}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Section 4.4: Google Gemini API */}
                <div className="space-y-3 p-4 rounded-2xl bg-surface-subtle/30 border border-border/70">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-xs text-text">
                      {t('settings.geminiApiTitle')}
                    </h4>
                    <span
                      className={cn(
                        'text-[10px] font-mono flex items-center gap-1',
                        geminiKey ? 'text-status-strong' : 'text-text-dim'
                      )}
                    >
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          geminiKey ? 'bg-status-strong' : 'bg-text-dim'
                        )}
                      />
                      {geminiKey ? t('settings.statusCustom') : t('settings.statusDefault')}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="api-gemini-key" className="text-xs font-semibold text-text">
                      {t('settings.geminiKeyLabel')}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showGeminiKey ? 'text' : 'password'}
                          id="api-gemini-key"
                          value={geminiKey}
                          onChange={e => setGeminiKey(e.target.value)}
                          placeholder="AIzaSy..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:border-brand pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowGeminiKey(v => !v)}
                          className="toggle-api-key-btn absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer p-1"
                          title={t('settings.showHideKey')}
                        >
                          {showGeminiKey ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTestKey('Gemini API', geminiKey)}
                        className="btn-test-api h-10 px-4 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      >
                        {t('common.test')}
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
          <Button type="button" id="cancel-settings-btn" variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            id="save-settings-btn"
            disabled={isSaving}
            isLoading={isSaving}
            onClick={handleSaveChanges}
          >
            {t('settings.saveChanges')}
          </Button>
        </div>
      </div>
    </div>
  );
}
