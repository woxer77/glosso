import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_VIDEO_HEIGHT, MAX_VIDEO_HEIGHT, MIN_VIDEO_HEIGHT } from "../constants/player";

interface CenterPlaceholderProps {
  lessonTitle?: string;
  isLoading?: boolean;
}

const SKELETON_SENTENCE_ROWS = [
  { lineWidth: "w-4/5", subWidth: "w-2/5" },
  { lineWidth: "w-3/4", subWidth: "w-1/2" },
  { lineWidth: "w-5/6", subWidth: "w-1/3" },
];

export function CenterPlaceholder({ lessonTitle, isLoading = true }: CenterPlaceholderProps) {
  return (
    <section
      id="player-center-panel"
      className="flex-1 min-w-0 flex flex-col h-full bg-bg overflow-hidden relative select-none md:select-auto"
      aria-label="Studio Video Player and Sentence Trainer"
      aria-busy={isLoading}
    >
      <div
        id="video-player-container"
        className="relative w-full bg-surface-subtle/70 border-b border-border shrink-0 flex flex-col justify-between overflow-hidden p-4 sm:p-5"
        style={{
          height: `${DEFAULT_VIDEO_HEIGHT}px`,
          minHeight: `${MIN_VIDEO_HEIGHT}px`,
          maxHeight: `${MAX_VIDEO_HEIGHT}px`,
        }}
      >
        <div className="flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-brand/50 shrink-0" />
            {lessonTitle ? (
              <p className="font-heading font-semibold text-xs sm:text-sm text-text-muted truncate">
                {lessonTitle}
              </p>
            ) : (
              <span className="h-4 w-44 sm:w-64 rounded-md bg-surface-hover inline-block" />
            )}
          </div>
          <span className="h-5 w-24 rounded-full bg-surface-hover shrink-0 inline-block" />
        </div>

        <div className="flex items-center justify-center my-auto">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-surface-hover/90 border border-border/60 flex items-center justify-center animate-pulse">
            <Play className="w-7 h-7 sm:w-8 sm:h-8 translate-x-0.5 text-text-dim/60" />
          </div>
        </div>

        <div className="space-y-2.5 animate-pulse">
          <div className="h-1.5 w-full rounded-full bg-surface-hover overflow-hidden">
            <div className="h-full w-1/3 rounded-full bg-brand/40" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-surface-hover inline-block" />
              <span className="h-3.5 w-20 rounded bg-surface-hover inline-block" />
            </div>
            <div className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-surface-hover inline-block" />
              <span className="h-4 w-4 rounded bg-surface-hover inline-block" />
            </div>
          </div>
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
              className="rounded-xl border border-border/80 bg-surface p-3 flex items-start justify-between gap-3 animate-pulse"
            >
              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                <span className="h-5 w-12 rounded-md bg-surface-subtle shrink-0 inline-block" />
                <div className="flex-1 space-y-2 pt-0.5">
                  <div className={cn("h-3.5 rounded bg-surface-subtle", row.lineWidth)} />
                  <div className={cn("h-3 rounded bg-surface-subtle/80", row.subWidth)} />
                </div>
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
