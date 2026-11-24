"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import YouTube, { type YouTubeEvent, type YouTubeProps } from "react-youtube";
import { CaptionsOff, Pause, Play } from "lucide-react";
import { toast } from "sonner";
import type { Lesson, Sentence } from "@prisma/client";
import { cn } from "@/lib/utils";
import { ResizeDivider } from "./resize-divider";
import { PlayerControls } from "./player-controls";
import { SentencesHistory } from "./sentences-history";
import { TypingBar } from "./typing-bar";
import { usePlayerStore } from "../store/player-store";
import {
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

export interface PlayerCenterProps {
  courseId: string;
  lesson: Lesson;
  sentences: Sentence[];
  lastTimecode?: number;
}

export function PlayerCenter({
  courseId,
  lesson,
  sentences,
  lastTimecode = 0,
}: PlayerCenterProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [videoHeight, setVideoHeight] = useState(DEFAULT_VIDEO_HEIGHT);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const player = usePlayerStore((s) => s.player);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isReady = usePlayerStore((s) => s.isReady);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const setPlayer = usePlayerStore((s) => s.setPlayer);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setCurrentTime = usePlayerStore((s) => s.setCurrentTime);
  const setDuration = usePlayerStore((s) => s.setDuration);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const play = usePlayerStore((s) => s.play);

  const createSentenceMutation = useCreateSentenceMutation(lesson.id, courseId);
  const deleteSentenceMutation = useDeleteSentenceMutation(lesson.id, courseId);
  const updateProgressMutation = useUpdateProgressMutation(lesson.id, courseId);

  // Sync current time while video is playing
  useEffect(() => {
    if (!isPlaying || !player) return;

    const interval = setInterval(() => {
      try {
        const time = player.getCurrentTime();
        if (typeof time === "number" && !Number.isNaN(time)) {
          setCurrentTime(time);
        }
      } catch {
        // Player might be unmounted or buffering
      }
    }, 250);

    return () => clearInterval(interval);
  }, [isPlaying, player, setCurrentTime]);

  // Periodically save user progress
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      if (currentTime > 0) {
        updateProgressMutation.mutate({ timecode: Math.floor(currentTime) });
      }
    }, PROGRESS_UPDATE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isPlaying, currentTime, updateProgressMutation]);

  const handlePlayerReady = (event: YouTubeEvent) => {
    const p = event.target;
    setPlayer(p);
    const dur = p.getDuration?.() ?? lesson.duration;
    if (dur > 0) setDuration(dur);

    if (lastTimecode > 0) {
      p.seekTo(lastTimecode, true);
      setCurrentTime(lastTimecode);
    }
  };

  const handleResize = useCallback((delta: number) => {
    setVideoHeight((h) => Math.min(MAX_VIDEO_HEIGHT, Math.max(MIN_VIDEO_HEIGHT, h + delta)));
  }, []);

  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      containerRef.current.requestFullscreen();
    }
  };

  const handleJumpToTime = (timecode: number) => {
    seekTo(timecode);
    play();
  };

  const handleSubmitSentence = async (text: string) => {
    const time = Math.floor(usePlayerStore.getState().currentTime);
    try {
      await createSentenceMutation.mutateAsync({ text, timecode: time });
      toast.success("Sentence saved");
    } catch {
      toast.error("Failed to save sentence");
    }
  };

  const handleDeleteSentence = async (sentenceId: string) => {
    setDeletingId(sentenceId);
    try {
      await deleteSentenceMutation.mutateAsync(sentenceId);
      toast.success("Sentence removed");
    } catch {
      toast.error("Failed to delete sentence");
    } finally {
      setDeletingId(null);
    }
  };

  const youtubeOpts: YouTubeProps["opts"] = {
    height: "100%",
    width: "100%",
    playerVars: {
      autoplay: 0,
      controls: 0,
      modestbranding: 1,
      rel: 0,
      cc_load_policy: 0,
      iv_load_policy: 3,
      disablekb: 1,
    },
  };

  return (
    <section
      id="player-center-panel"
      className="flex-1 min-w-0 flex flex-col h-full bg-bg overflow-hidden relative select-none md:select-auto"
      aria-label="Studio Video Player and Sentence Trainer"
    >
      <div
        ref={containerRef}
        id="video-player-container"
        style={{ height: `${videoHeight}px` }}
        className="relative w-full bg-black shrink-0 flex flex-col justify-between overflow-hidden shadow-md group/video"
      >
        {/* Background thumbnail fallback */}
        {(!isReady || !lesson.youtubeVideoId) && lesson.thumbnailUrl && (
          <div className="absolute inset-0 z-0">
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
              onEnd={() => setIsPlaying(false)}
              className="w-full h-full"
              iframeClassName="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Top Player Header */}
        <div className="relative z-10 p-3 sm:p-4 flex items-center justify-between gap-3 text-white pointer-events-none">
          <div className="flex items-center gap-2.5 truncate">
            <div className="w-2 h-2 rounded-full bg-brand animate-pulse" />
            <p className="font-heading font-semibold text-xs sm:text-sm truncate drop-shadow">
              {lesson.title}
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-md text-white border border-white/20 flex items-center gap-1.5 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Active Listening Mode
          </span>
        </div>

        {/* Center Play/Pause button */}
        <div className="relative z-10 flex items-center justify-center my-auto pointer-events-none">
          <button
            type="button"
            id="player-center-toggle-btn"
            onClick={togglePlay}
            className={cn(
              "w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-brand/90 hover:bg-brand text-brand-fg flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all cursor-pointer pointer-events-auto",
              isPlaying ? "opacity-0 group-hover/video:opacity-100" : "opacity-100"
            )}
            aria-label={isPlaying ? "Pause video" : "Play video"}
          >
            {isPlaying ? (
              <Pause className="w-7 h-7 sm:w-9 sm:h-9 fill-current" />
            ) : (
              <Play className="w-7 h-7 sm:w-9 sm:h-9 translate-x-0.5 fill-current" />
            )}
          </button>
        </div>

        {/* Pedagogical Notice */}
        <div className="relative z-10 mx-3 sm:mx-6 mb-2 pointer-events-none">
          <div className="py-1.5 px-3 rounded-lg bg-surface/80 dark:bg-black/70 backdrop-blur-md border border-border flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-text dark:text-zinc-200">
              <CaptionsOff className="w-4 h-4 text-text-dim shrink-0" />
              <span className="text-[11px] font-medium leading-tight">
                Subtitles disabled by design: train your listening comprehension directly.
              </span>
            </div>
            <span className="text-[10px] text-text-dim font-semibold shrink-0 uppercase tracking-wide hidden sm:inline">
              Active Listening Mode
            </span>
          </div>
        </div>

        {/* Bottom controls */}
        <PlayerControls
          onToggleFullscreen={handleToggleFullscreen}
          channelTitle="YouTube Stream"
        />
      </div>

      <ResizeDivider
        id="horizontal-resize-divider"
        direction="horizontal"
        onResize={handleResize}
        title="Drag to resize video player height"
      />

      <SentencesHistory
        sentences={sentences}
        onJumpToTime={handleJumpToTime}
        onDeleteSentence={handleDeleteSentence}
        deletingSentenceId={deletingId}
      />

      <TypingBar
        onSubmitSentence={handleSubmitSentence}
        isSubmitting={createSentenceMutation.isPending}
      />
    </section>
  );
}
