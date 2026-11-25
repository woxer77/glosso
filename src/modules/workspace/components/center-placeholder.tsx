import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_VIDEO_HEIGHT, MAX_VIDEO_HEIGHT, MIN_VIDEO_HEIGHT } from "../constants/player";

interface CenterPlaceholderProps {
  lessonTitle?: string;
  isLoading?: boolean;
}

const SKELETON_SENTENCE_ROWS = [
  { lineWidth: "w-4/5" },
  { lineWidth: "w-3/4" },
  { lineWidth: "w-5/6" },
];

export function CenterPlaceholder({ isLoading = true }: CenterPlaceholderProps) {
  return (
    <section
      id="player-center-panel"
      className="flex-1 min-w-0 flex flex-col h-full bg-bg overflow-hidden relative select-none md:select-auto"
      aria-label="Studio Video Player and Sentence Trainer"
      aria-busy={isLoading}
    >
      <div
        id="video-player-container"
        className="relative w-full bg-surface-subtle/70 border-b border-border shrink-0 flex items-center justify-center overflow-hidden p-4 sm:p-5"
        style={{
          height: `${DEFAULT_VIDEO_HEIGHT}px`,
          minHeight: `${MIN_VIDEO_HEIGHT}px`,
          maxHeight: `${MAX_VIDEO_HEIGHT}px`,
        }}
      >
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-surface-hover/90 border border-border/60 flex items-center justify-center animate-pulse">
          <Play className="w-7 h-7 sm:w-8 sm:h-8 translate-x-0.5 text-text-dim/60" />
        </div>
      </div>

      <div className="h-1.5 w-full bg-border/60 shrink-0" aria-hidden="true" />

      <div
        id="sentences-history-skeleton"
        className="flex-1 min-h-0 flex flex-col bg-bg overflow-hidden"
      >
        <div className="px-4 py-2.5 border-b border-border bg-surface flex items-center justify-between gap-2 shrink-0">
          <span className="font-heading font-bold text-xs sm:text-sm text-text">
            Sentences History
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {SKELETON_SENTENCE_ROWS.map((row, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-border/80 bg-surface p-3 flex items-center justify-between gap-3 animate-pulse"
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <span className="h-5 w-12 rounded-md bg-surface-subtle shrink-0 inline-block" />
                <div className={cn("h-4 rounded bg-surface-subtle", row.lineWidth)} />
              </div>
              <span className="w-6 h-6 rounded bg-surface-subtle shrink-0 inline-block" />
            </div>
          ))}
        </div>
      </div>

      <div
        id="typing-bar-skeleton"
        className="border-t border-border bg-surface p-2.5 sm:p-3 shrink-0 z-30"
      >
        <div className="flex items-stretch gap-2 h-10 animate-pulse">
          <div className="flex items-stretch gap-1 shrink-0">
            <span className="w-12 sm:w-14 h-full rounded-lg bg-surface-subtle inline-block" />
            <span className="w-10 h-full rounded-lg bg-surface-subtle inline-block" />
            <span className="w-12 sm:w-14 h-full rounded-lg bg-surface-subtle inline-block" />
          </div>
          <div className="flex-1 h-full rounded-lg border border-border bg-surface-subtle/70" />
          <div className="w-16 h-full rounded-lg bg-brand/30 shrink-0" />
        </div>
      </div>
    </section>
  );
}
