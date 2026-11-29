"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Headphones, Pause, Play, RotateCcw, RotateCw, Video } from "lucide-react";
import YouTube, { type YouTubeEvent, type YouTubeProps } from "react-youtube";
import { toast } from "sonner";
import type { Lesson, Sentence } from "@prisma/client";
import { cn } from "@/lib/utils";
import { useClientPreferences } from "@/modules/settings";
import { ResizeDivider } from "./resize-divider";
import { SentencesHistory } from "./sentences-history";
import { TypingBar } from "./typing-bar";
import { usePlayerStore } from "../store/player-store";
import {
  isOptimisticSentenceId,
  useCreateSentenceMutation,
  useDeleteSentenceMutation,
  useUpdateProgressMutation,
} from "../api/workspace-api";
import {
  MIN_VIDEO_HEIGHT,
  MAX_VIDEO_HEIGHT,
  DEFAULT_VIDEO_HEIGHT,
  PROGRESS_UPDATE_INTERVAL_MS,
} from "../constants/player";
import {
  WORKSPACE_STORAGE_KEYS,
  clampDimension,
  readStoredDimension,
  writeStoredDimension,
} from "@/modules/workspace/lib/layout-storage";
import { sendProgressBeacon } from "@/modules/workspace/lib/progress-beacon";
import { useTranslation } from "@/modules/i18n";
import type { HighlightVocabularyItem } from "../lib/vocabulary-highlight";

export const LESSON_COMPLETION_THRESHOLD = 0.9;

export function shouldMarkLessonCompleted(
  currentTime: number,
  duration: number,
  alreadyMarked: boolean
): boolean {
  return !alreadyMarked && duration > 0 && currentTime / duration > LESSON_COMPLETION_THRESHOLD;
}

export interface PlayerCenterProps {
  courseId: string;
  lesson: Lesson;
  sentences: Sentence[];
  lastTimecode?: number;
  nativeLangLabel?: string;
  speechLang?: string;
  vocabularyItems?: readonly HighlightVocabularyItem[];
  onAddVocabulary?: (item: {
    text: string;
    type: "word" | "expression";
    contextSentence: string;
  }) => void;
}

export function PlayerCenter({
  courseId,
  lesson,
  sentences,
  lastTimecode = 0,
  nativeLangLabel,
  speechLang,
  vocabularyItems,
  onAddVocabulary,
}: PlayerCenterProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [videoHeight, setVideoHeight] = useState(DEFAULT_VIDEO_HEIGHT);
  const videoHeightRef = useRef(DEFAULT_VIDEO_HEIGHT);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [hasResumed, setHasResumed] = useState(false);
  const [isAudioOnly, setIsAudioOnly] = useState(false);
  const { seekInterval } = useClientPreferences();
  const hasMarkedCompletedRef = useRef(false);
  const latestTimeRef = useRef(0);

  // Read persisted height only after mount so SSR and initial client markup match
  useEffect(() => {
    const storedHeight = readStoredDimension(
      WORKSPACE_STORAGE_KEYS.videoHeight,
      DEFAULT_VIDEO_HEIGHT,
      MIN_VIDEO_HEIGHT,
      MAX_VIDEO_HEIGHT
    );
    videoHeightRef.current = storedHeight;
    setVideoHeight(storedHeight);
  }, []);

  // Flush latest playback timecode via Beacon API on pagehide, tab hide, or SPA unmount
  useEffect(() => {
    const flushProgressBeacon = () => {
      const livePlayer = usePlayerStore.getState().player;
      let time = Math.max(usePlayerStore.getState().currentTime, latestTimeRef.current);
      try {
        const playerTime = livePlayer?.getCurrentTime?.();
        if (typeof playerTime === "number" && Number.isFinite(playerTime)) {
          time = playerTime;
        }
      } catch {
        // Fall back to stored currentTime if YouTube iframe is already tearing down
      }
      const roundedTime = Math.floor(time);
      if (roundedTime > 0) {
        sendProgressBeacon(lesson.id, courseId, roundedTime);
      }
    };

    const handlePageHide = () => {
      flushProgressBeacon();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushProgressBeacon();
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      flushProgressBeacon();
    };
  }, [lesson.id, courseId]);

  useEffect(() => {
    hasMarkedCompletedRef.current = false;
    latestTimeRef.current = 0;
    setHasResumed(false);
    return () => {
      // Clear player instance and playback timers/state when switching lessons or leaving workspace
      usePlayerStore.getState().reset();
    };
  }, [lesson.id]);

  const player = usePlayerStore((s) => s.player);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isReady = usePlayerStore((s) => s.isReady);
  const setPlayer = usePlayerStore((s) => s.setPlayer);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const play = usePlayerStore((s) => s.play);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const rewind = usePlayerStore((s) => s.rewind);
  const forward = usePlayerStore((s) => s.forward);

  const createSentenceMutation = useCreateSentenceMutation(lesson.id, courseId);
  const deleteSentenceMutation = useDeleteSentenceMutation(lesson.id, courseId);
  const updateProgressMutation = useUpdateProgressMutation(lesson.id, courseId);
  const updateProgressMutateRef = useRef(updateProgressMutation.mutate);
  updateProgressMutateRef.current = updateProgressMutation.mutate;

  const markCompletedIfThresholdReached = useCallback(
    (time: number, dur: number) => {
      if (shouldMarkLessonCompleted(time, dur, hasMarkedCompletedRef.current)) {
        hasMarkedCompletedRef.current = true;
        updateProgressMutateRef.current({
          timecode: Math.floor(time),
          isCompleted: true,
        });
      }
    },
    []
  );

  // Sync current time while video is playing and detect >90% completion once per session
  useEffect(() => {
    if (!isPlaying || !player) return;

    const interval = setInterval(() => {
      try {
        const time = player.getCurrentTime();
        if (typeof time === "number" && !Number.isNaN(time)) {
          latestTimeRef.current = time;
          setCurrentTime(time);
          const storeDuration = usePlayerStore.getState().duration;
          const effectiveDuration = storeDuration > 0 ? storeDuration : lesson.duration;
          markCompletedIfThresholdReached(time, effectiveDuration);
        }
      } catch {
        // Player might be unmounted or buffering
      }
    }, 250);

    return () => clearInterval(interval);
  }, [isPlaying, player, lesson.duration, setCurrentTime, markCompletedIfThresholdReached]);

  // Periodically save user progress without resetting the interval on currentTime updates
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      const time = Math.floor(usePlayerStore.getState().currentTime);
      if (time > 0) {
        updateProgressMutateRef.current({ timecode: time });
      }
    }, PROGRESS_UPDATE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isPlaying]);

  const handlePlayerReady = (event: YouTubeEvent) => {
    const p = event.target;
    setPlayer(p);
    const dur = p.getDuration?.() ?? lesson.duration;
    if (dur > 0) setDuration(dur);
  };

  const handleResize = useCallback((delta: number) => {
    const next = clampDimension(
      videoHeightRef.current + delta,
      MIN_VIDEO_HEIGHT,
      MAX_VIDEO_HEIGHT
    );
    if (next === videoHeightRef.current) return;
    videoHeightRef.current = next;
    setVideoHeight(next);
    writeStoredDimension(WORKSPACE_STORAGE_KEYS.videoHeight, next);
  }, []);

  const handleJumpToTime = (timecode: number) => {
    seekTo(timecode);
    play();
  };

  const handleJumpToSavedTime = () => {
    if (lastTimecode > 0) {
      handleJumpToTime(lastTimecode);
      setHasResumed(true);
    }
  };

  const handleSubmitSentence = async (text: string) => {
    const time = Math.floor(usePlayerStore.getState().currentTime);
    try {
      await createSentenceMutation.mutateAsync({ text, timecode: time });
    } catch (error) {
      toast.error(t("workspace.failedSaveSentence"));
      throw error;
    }
  };

  const handleDeleteSentence = async (sentenceId: string) => {
    if (isOptimisticSentenceId(sentenceId)) return;
    setDeletingId(sentenceId);
    try {
      await deleteSentenceMutation.mutateAsync(sentenceId);
    } catch {
      toast.error(t("workspace.failedDeleteSentence"));
    } finally {
      setDeletingId(null);
    }
  };

  const youtubeOpts: YouTubeProps["opts"] = {
    height: "100%",
    width: "100%",
    playerVars: {
      autoplay: 0,
      controls: 1,
      modestbranding: 1,
      rel: 0,
      cc_load_policy: 0,
      iv_load_policy: 3,
      disablekb: 0,
    },
  };

  return (
    <section
      id="player-center-panel"
      className="flex-1 min-w-0 flex flex-col h-full bg-bg overflow-hidden relative select-none md:select-auto"
      aria-label={t("workspace.playerAriaLabel")}
    >
      <div
        ref={containerRef}
        id="video-player-container"
        style={{ height: isAudioOnly ? "0px" : `${videoHeight}px` }}
        className={cn(
          "relative w-full bg-black shrink-0 overflow-hidden shadow-md group/video transition-[height,opacity] duration-200",
          isAudioOnly && "h-0 opacity-0 pointer-events-none shadow-none"
        )}
      >
        {/* Background thumbnail fallback */}
        {(!isReady || !lesson.youtubeVideoId) && lesson.thumbnailUrl && (
          <div className="absolute inset-0 z-0 pointer-events-none">
            <img
              src={lesson.thumbnailUrl}
              alt={lesson.title}
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/70" />
          </div>
        )}

        {/* YouTube Video iframe */}
        {lesson.youtubeVideoId && (
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-auto">
            <YouTube
              videoId={lesson.youtubeVideoId}
              opts={youtubeOpts}
              onReady={handlePlayerReady}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnd={() => {
                const storeDuration = usePlayerStore.getState().duration;
                const effectiveDuration = storeDuration > 0 ? storeDuration : lesson.duration;
                markCompletedIfThresholdReached(effectiveDuration, effectiveDuration);
                setIsPlaying(false);
              }}
              className="w-full h-full"
              iframeClassName="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {isAudioOnly && (
        <div
          id="audio-only-banner"
          className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border bg-surface-subtle/60 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Headphones className="w-4 h-4 text-brand shrink-0" />
            <span className="text-xs font-semibold text-text truncate">
              {t("workspace.audioOnlyMode")}
            </span>
          </div>
          <button
            type="button"
            id="btn-show-video"
            onClick={() => setIsAudioOnly(false)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-semibold text-text transition-colors cursor-pointer shrink-0"
          >
            <Video className="w-3.5 h-3.5" />
            <span>{t("workspace.showVideoToggle")}</span>
          </button>
        </div>
      )}

      <div
        id="mobile-player-controls"
        className="sm:hidden flex items-center justify-between gap-2 px-3 py-2 border-b border-border bg-surface shrink-0"
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            id="mobile-btn-replay-5"
            onClick={() => rewind(seekInterval)}
            className="h-9 px-2.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title={t("workspace.rewindTitle", { seconds: seekInterval })}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="font-mono font-bold">-{seekInterval}s</span>
          </button>

          <button
            type="button"
            id="mobile-btn-play-toggle"
            onClick={togglePlay}
            className="h-9 w-10 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text flex items-center justify-center transition-colors cursor-pointer"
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
            id="mobile-btn-forward-5"
            onClick={() => forward(seekInterval)}
            className="h-9 px-2.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            title={t("workspace.forwardTitle", { seconds: seekInterval })}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="font-mono font-bold">+{seekInterval}s</span>
          </button>
        </div>

        <button
          type="button"
          id="btn-toggle-audio-only"
          onClick={() => setIsAudioOnly((prev) => !prev)}
          aria-pressed={isAudioOnly}
          className={cn(
            "h-9 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0",
            isAudioOnly
              ? "border-brand/50 bg-brand/15 text-brand"
              : "border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text"
          )}
        >
          {isAudioOnly ? (
            <>
              <Video className="w-3.5 h-3.5 shrink-0" />
              <span>{t("workspace.showVideoToggle")}</span>
            </>
          ) : (
            <>
              <Headphones className="w-3.5 h-3.5 shrink-0" />
              <span>{t("workspace.audioOnlyToggle")}</span>
            </>
          )}
        </button>
      </div>

      {!isAudioOnly && (
        <ResizeDivider
          id="horizontal-resize-divider"
          direction="horizontal"
          onResize={handleResize}
          title={t("workspace.dragToResizeVideo")}
        />
      )}

      <SentencesHistory
        sentences={sentences}
        onJumpToTime={handleJumpToTime}
        onDeleteSentence={handleDeleteSentence}
        onAddVocabulary={onAddVocabulary}
        vocabularyItems={vocabularyItems}
        nativeLangLabel={nativeLangLabel}
        speechLang={speechLang}
        deletingSentenceId={deletingId}
        savedTimecode={lastTimecode}
        hasResumed={hasResumed}
        onJumpToSavedTime={handleJumpToSavedTime}
      />

      <TypingBar
        onSubmitSentence={handleSubmitSentence}
        isSubmitting={createSentenceMutation.isPending}
        isAudioOnly={isAudioOnly}
        onToggleAudioOnly={() => setIsAudioOnly((prev) => !prev)}
      />
    </section>
  );
}
