import { CaptionsOff, Play } from "lucide-react";

interface CenterPlaceholderProps {
  lessonTitle?: string;
}

export function CenterPlaceholder({ lessonTitle }: CenterPlaceholderProps) {
  return (
    <section
      id="player-center-panel"
      className="flex-1 min-w-0 flex flex-col h-full bg-bg overflow-hidden relative select-none md:select-auto"
      aria-label="Studio Video Player and Sentence Trainer"
    >
      <div
        id="video-player-container"
        className="relative w-full bg-black shrink-0 flex flex-col justify-between overflow-hidden shadow-md"
        style={{ height: "380px", minHeight: "220px", maxHeight: "600px" }}
      >
        <div className="relative z-10 p-3 sm:p-4 flex items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-2.5 truncate">
            <div className="w-2 h-2 rounded-full bg-brand animate-pulse" />
            <p className="font-heading font-semibold text-xs sm:text-sm truncate drop-shadow">
              {lessonTitle || "Active Lesson Stream"}
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-md text-white border border-white/20">
            Active Listening Mode
          </span>
        </div>

        <div className="relative z-10 flex items-center justify-center my-auto">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-brand/90 text-brand-fg flex items-center justify-center shadow-2xl">
            <Play className="w-7 h-7 sm:w-9 sm:h-9 translate-x-0.5 fill-current" />
          </div>
        </div>

        <div className="relative z-10 mx-3 sm:mx-6 mb-2">
          <div className="py-1.5 px-3 rounded-lg bg-surface/80 dark:bg-black/70 backdrop-blur-md border border-border flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-text dark:text-zinc-200">
              <CaptionsOff className="w-4 h-4 text-text-dim shrink-0" />
              <span className="text-[11px] font-medium leading-tight">
                Subtitles disabled by design: train your listening comprehension directly.
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-text-dim bg-bg">
        <p className="text-xs font-medium">Sentences history and typing trainer load here</p>
      </div>
    </section>
  );
}
