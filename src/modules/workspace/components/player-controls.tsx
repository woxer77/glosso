"use client";

import { useRef } from "react";
import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { usePlayerStore } from "../store/player-store";
import { formatDuration } from "../lib/format";

interface PlayerControlsProps {
  onToggleFullscreen?: () => void;
  channelTitle?: string;
}

export function PlayerControls({
  onToggleFullscreen,
  channelTitle = "YouTube Stream",
}: PlayerControlsProps) {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const seekTo = usePlayerStore((s) => s.seekTo);

  const timelineRef = useRef<HTMLDivElement>(null);

  const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current || duration <= 0) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));
    seekTo(pct * duration);
  };

  const handleVolumeClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));
    setVolume(Math.round(pct * 100));
  };

  return (
    <div className="relative z-10 px-3 sm:px-4 pb-2 pt-1 flex flex-col gap-1 text-white bg-gradient-to-t from-black via-black/80 to-transparent">
      <div
        ref={timelineRef}
        onClick={handleTimelineClick}
        className="relative w-full h-1.5 hover:h-2.5 bg-white/25 rounded-full cursor-pointer transition-all group"
        id="player-timeline-bar"
      >
        <div
          id="player-progress-fill"
          style={{ width: `${progressPercent}%` }}
          className="h-full bg-brand rounded-full relative pointer-events-none"
        >
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            id="player-play-btn"
            onClick={togglePlay}
            className="text-white hover:text-white/80 transition-colors cursor-pointer"
            title="Play/Pause (Space)"
            aria-label={isPlaying ? "Pause video" : "Play video"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>
          <span
            id="player-timecode"
            className="font-mono text-[11px] text-zinc-300 font-semibold tracking-wider"
          >
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 group/vol">
            <button
              type="button"
              onClick={toggleMute}
              className="text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title={isMuted ? "Unmute" : "Mute"}
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <div
              onClick={handleVolumeClick}
              className="w-14 h-1 bg-white/30 rounded-full hidden sm:block relative cursor-pointer"
              title="Adjust volume"
            >
              <div
                style={{ width: `${isMuted ? 0 : volume}%` }}
                className="h-full bg-white rounded-full pointer-events-none"
              />
            </div>
          </div>

          <span className="text-[10px] text-zinc-400 font-medium hidden md:inline truncate max-w-[180px]">
            {channelTitle}
          </span>

          {onToggleFullscreen && (
            <button
              type="button"
              id="player-fullscreen-btn"
              onClick={onToggleFullscreen}
              className="text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title="Fullscreen"
              aria-label="Toggle fullscreen"
            >
              <Maximize className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
