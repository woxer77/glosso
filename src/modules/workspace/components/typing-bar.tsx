"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { usePlayerStore } from "../store/player-store";

interface TypingBarProps {
  onSubmitSentence: (text: string) => Promise<void>;
  isSubmitting?: boolean;
}

export function TypingBar({ onSubmitSentence, isSubmitting = false }: TypingBarProps) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const rewind = usePlayerStore((s) => s.rewind);
  const forward = usePlayerStore((s) => s.forward);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput =
        activeEl?.tagName === "INPUT" ||
        activeEl?.tagName === "TEXTAREA" ||
        (activeEl as HTMLElement)?.isContentEditable;

      if (isInput) return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "j" || e.key === "J") {
        e.preventDefault();
        rewind();
      } else if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        forward();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay, rewind, forward]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isSubmitting) return;

    try {
      await onSubmitSentence(trimmed);
      setText("");
      inputRef.current?.focus();
    } catch {
      // Error handling is handled upstream in the mutation
    }
  };

  return (
    <div className="border-t border-border bg-surface p-2.5 sm:p-3 shrink-0 z-30">
      <form
        id="typing-trainer-form"
        onSubmit={handleSubmit}
        className="flex items-stretch gap-2 h-10"
      >
        <div className="flex items-stretch gap-1 shrink-0">
          <button
            type="button"
            id="btn-replay-5"
            onClick={() => rewind()}
            className="h-full px-2.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title="Rewind 5 seconds (J)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="text-xs font-mono font-bold">-5s</span>
          </button>

          <button
            type="button"
            id="btn-bottom-play-toggle"
            onClick={togglePlay}
            className="h-full w-10 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text flex items-center justify-center transition-colors cursor-pointer"
            title="Play / Pause Video (Space)"
            aria-label={isPlaying ? "Pause video" : "Play video"}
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
            onClick={() => forward()}
            className="h-full px-2.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title="Forward 5 seconds (L)"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="text-xs font-mono font-bold">+5s</span>
          </button>
        </div>

        <div className="flex-1 relative flex items-stretch">
          <input
            ref={inputRef}
            type="text"
            id="sentence-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type the sentence you just heard in the video..."
            autoComplete="off"
            disabled={isSubmitting}
            className="w-full h-full px-3.5 rounded-lg border border-border bg-bg text-text text-xs sm:text-sm placeholder:text-text-dim focus:outline-none focus:border-brand transition-all shadow-inner box-border"
          />
        </div>

        <button
          type="submit"
          id="save-sentence-btn"
          disabled={!text.trim() || isSubmitting}
          className="h-full px-4 rounded-lg bg-brand hover:opacity-90 disabled:opacity-50 text-brand-fg font-medium text-xs flex items-center justify-center transition-all cursor-pointer shrink-0 box-border gap-1.5"
        >
          {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
