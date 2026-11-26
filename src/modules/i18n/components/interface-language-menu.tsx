"use client";

import { ArrowLeft, Check } from "lucide-react";
import type { PlatformLanguageCode } from "@/modules/settings/constants/languages";
import { cn } from "@/lib/utils";
import { INTERFACE_LANGUAGE_OPTIONS } from "../constants/languages";
import { useTranslation } from "../store/i18n-store";

interface InterfaceLanguageMenuProps {
  activeLang: PlatformLanguageCode;
  onSelect: (code: PlatformLanguageCode) => void;
  onBack: () => void;
}

export function InterfaceLanguageMenu({
  activeLang,
  onSelect,
  onBack,
}: InterfaceLanguageMenuProps) {
  const { t } = useTranslation();

  return (
    <div id="profile-language-view" className="transition-opacity duration-150">
      <div className="px-2 py-1.5 border-b border-border/80 mb-1 flex items-center gap-1.5">
        <button
          type="button"
          id="profile-lang-back-btn"
          onClick={onBack}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer shrink-0"
          aria-label={t("profile.backToMenu")}
          title={t("common.back")}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-heading font-bold text-xs text-text truncate">
            {t("profile.interfaceLanguage")}
          </p>
        </div>
      </div>

      <div className="px-1.5 space-y-0.5" id="languages-list-container">
        {INTERFACE_LANGUAGE_OPTIONS.map((option) => {
          const isSelected = activeLang === option.code;

          return (
            <button
              key={option.code}
              type="button"
              data-lang-code={option.code}
              data-lang-name={option.label}
              onClick={() => onSelect(option.code)}
              className={cn(
                "lang-select-btn w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-surface-hover transition-colors cursor-pointer text-left group",
                isSelected ? "text-text bg-surface-subtle/60" : "text-text-muted hover:text-text"
              )}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] font-mono font-semibold text-text-dim uppercase w-5 shrink-0">
                  {option.shortCode}
                </span>
                <span className="font-medium truncate">{option.label}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!option.hasNativeDictionary && (
                  <span className="text-[9px] font-mono text-text-dim uppercase">
                    {t("profile.fallbackEn")}
                  </span>
                )}
                {isSelected && (
                  <Check className="lang-check-icon w-3.5 h-3.5 text-brand shrink-0" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
