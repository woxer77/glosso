"use client";

import { useRef, useState } from "react";
import { Headphones, Info, Pause, Play, RotateCcw, RotateCw, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation, type TranslationKey } from "@/modules/i18n";
import { useClientPreferences } from "@/modules/settings";
import { PLAYER_HOTKEY_HINTS } from "../constants/hotkeys";
import { usePlayerStore } from "../store/player-store";

const HINT_ACTION_KEYS: Record<string, TranslationKey> = {
  "play-pause": "hotkeys.playPause",
  "volume-step": "hotkeys.volumeStep",
};

interface TypingBarProps {
  onSubmitSentence: (text: string) => Promise<void>;
  isSubmitting?: boolean;
  disabled?: boolean;
  isAudioOnly?: boolean;
  onToggleAudioOnly?: () => void;
}

export function TypingBar({
  onSubmitSentence,
  disabled = false,
  isAudioOnly = false,
  onToggleAudioOnly,
}: TypingBarProps) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { seekInterval } = useClientPreferences();

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const rewind = usePlayerStore((s) => s.rewind);
  const forward = usePlayerStore((s) => s.forward);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    setText("");
    inputRef.current?.focus();

    try {
      await onSubmitSentence(trimmed);
    } catch {
      // Restore submitted text if the user hasn't typed a replacement yet
      setText((current) => (current.trim() ? current : trimmed));
      inputRef.current?.focus();
    }
  };

  return (
    <div className="border-t border-border bg-surface p-2.5 sm:p-3 shrink-0 z-30">
      <form
        id="typing-trainer-form"
        onSubmit={handleSubmit}
        className="flex items-stretch gap-2 h-10"
      >
        <div className="hidden sm:flex items-stretch gap-1 shrink-0">
          <button
            type="button"
            id="btn-replay-5"
            disabled={disabled}
            onClick={() => rewind(seekInterval)}
            className="h-full px-2.5 rounded-lg border border-border bg-surface hover:bg-surface-hover disabled:opacity-50 disabled:pointer-events-none text-text-muted hover:text-text text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title={t("workspace.rewindTitle", { seconds: seekInterval })}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="text-xs font-mono font-bold">-{seekInterval}s</span>
          </button>

          <button
            type="button"
            id="btn-bottom-play-toggle"
            disabled={disabled}
            onClick={togglePlay}
            className="h-full w-10 rounded-lg border border-border bg-surface hover:bg-surface-hover disabled:opacity-50 disabled:pointer-events-none text-text flex items-center justify-center transition-colors cursor-pointer"
            title={t("workspace.playPauseTitle")}
            aria-label={isPlaying ? t("workspace.pauseVideo") : t("workspace.playVideo")}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            id="btn-forward-5"
            disabled={disabled}
            onClick={() => forward(seekInterval)}
            className="h-full px-2.5 rounded-lg border border-border bg-surface hover:bg-surface-hover disabled:opacity-50 disabled:pointer-events-none text-text-muted hover:text-text text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title={t("workspace.forwardTitle", { seconds: seekInterval })}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="text-xs font-mono font-bold">+{seekInterval}s</span>
          </button>

          <button
            type="button"
            id="btn-desktop-audio-only"
            disabled={disabled || !onToggleAudioOnly}
            onClick={onToggleAudioOnly}
            aria-pressed={isAudioOnly}
            title={isAudioOnly ? t("workspace.showVideoToggle") : t("workspace.audioOnlyToggle")}
            aria-label={isAudioOnly ? t("workspace.showVideoToggle") : t("workspace.audioOnlyToggle")}
            className={cn(
              "h-full px-2.5 xl:px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none shrink-0",
              isAudioOnly
                ? "border-brand/50 bg-brand/15 text-brand"
                : "border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text"
            )}
          >
            {isAudioOnly ? (
              <>
                <Video className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">{t("workspace.showVideoToggle")}</span>
              </>
            ) : (
              <>
                <Headphones className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">{t("workspace.audioOnlyToggle")}</span>
              </>
            )}
          </button>
        </div>

        <div className="flex-1 relative flex items-stretch">
          <input
            ref={inputRef}
            type="text"
            id="sentence-input"
            name="sentence"
            value={text}
            disabled={disabled}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("workspace.typingPlaceholder")}
            autoComplete="off"
            className="w-full h-full pl-3.5 pr-9 rounded-lg border border-border bg-bg text-text text-xs sm:text-sm placeholder:text-text-dim focus:outline-none focus:border-brand disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-inner box-border"
          />

          <div
            className={cn(
              "absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center",
              disabled ? "pointer-events-none" : "group/hotkeys"
            )}
          >
            <button
              type="button"
              id="typing-hotkeys-info"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              aria-label={t("workspace.playerShortcutsAria")}
              aria-describedby={disabled ? undefined : "typing-hotkeys-tooltip"}
              className="w-5 h-5 rounded-full text-text-dim hover:text-text focus-visible:text-text disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-default focus:outline-none"
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {!disabled && (
              <div
                id="typing-hotkeys-tooltip"
                role="tooltip"
                className="pointer-events-none invisible opacity-0 group-hover/hotkeys:visible group-hover/hotkeys:opacity-100 group-focus-within/hotkeys:visible group-focus-within/hotkeys:opacity-100 transition-opacity duration-150 absolute bottom-full right-0 mb-2.5 w-64 rounded-xl border border-border bg-surface p-3 shadow-xl z-50"
              >
                <p className="text-[11px] font-heading font-bold text-text mb-2">
                  {t("workspace.playerShortcuts")}
                </p>
                <div className="space-y-1.5">
                  {PLAYER_HOTKEY_HINTS.map((hint) => (
                    <div
                      key={hint.id}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="text-text-muted">
                        {hint.id === "seek-step"
                          ? t("hotkeys.seekStepShort", { seconds: seekInterval })
                          : HINT_ACTION_KEYS[hint.id]
                          ? t(HINT_ACTION_KEYS[hint.id])
                          : hint.action}
                      </span>
                      <span className="flex items-center gap-0.5 shrink-0 font-mono text-[10px] font-semibold text-text">
                        {hint.keys.map((key, idx) => (
                          <span key={key} className="flex items-center gap-0.5">
                            <kbd className="px-1.5 py-0.5 rounded bg-bg border border-border/80">
                              {key}
                            </kbd>
                            {idx < hint.keys.length - 1 && (
                              <span className="text-text-dim">+</span>
                            )}
                          </span>
                        ))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          id="save-sentence-btn"
          disabled={disabled || !text.trim()}
          className="h-full px-4 rounded-lg bg-brand hover:opacity-90 disabled:opacity-50 disabled:pointer-events-none text-brand-fg font-medium text-xs flex items-center justify-center transition-all cursor-pointer shrink-0 box-border gap-1.5"
        >
          <span>{t("workspace.send")}</span>
        </button>
      </form>
    </div>
  );
}
