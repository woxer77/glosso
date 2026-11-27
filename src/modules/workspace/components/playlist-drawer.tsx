"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Check, Play, Search, Video, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import { formatDuration } from "../lib/format";
import type { QuickSwitcherLesson } from "../types/workspace";

export type PlaylistFilterType = "all" | "done" | "in-progress";

export interface PlaylistLessonItem extends QuickSwitcherLesson {
  thumbnailUrl?: string;
  timecode?: number;
  isCompleted?: boolean;
}

export interface PlaylistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle?: string;
  currentLessonId?: string;
  lessons: PlaylistLessonItem[];
}

interface DecoratedPlaylistLesson extends PlaylistLessonItem {
  isCurrent: boolean;
  computedStatus: "done" | "in-progress" | "upcoming";
  progressPercent: number;
  displayTimecode: number;
}

const PLAYLIST_ROW_ESTIMATE_PX = 76;
const PLAYLIST_VIRTUAL_OVERSCAN = 8;
const PLAYLIST_INITIAL_RECT = { width: 480, height: 600 };

export function decoratePlaylistLessons(
  lessons: PlaylistLessonItem[],
  currentLessonId?: string
): DecoratedPlaylistLesson[] {
  return lessons.map((lesson) => {
    const isCurrent = lesson.id === currentLessonId;

    let status: "done" | "in-progress" | "upcoming" = "upcoming";
    let progressPercent = 0;
    let displayTimecode = 0;

    if (Boolean(lesson.isCompleted)) {
      status = "done";
      progressPercent = 100;
      displayTimecode = lesson.duration;
    } else if (isCurrent || (lesson.timecode && lesson.timecode > 0)) {
      status = "in-progress";
      displayTimecode = lesson.timecode ?? 0;
      progressPercent =
        lesson.duration > 0
          ? Math.min(100, Math.round((displayTimecode / lesson.duration) * 100))
          : 0;
    }

    return {
      ...lesson,
      isCurrent,
      computedStatus: status,
      progressPercent,
      displayTimecode,
    };
  });
}

export function filterPlaylistLessons(
  decoratedLessons: DecoratedPlaylistLesson[],
  searchQuery: string,
  activeFilter: PlaylistFilterType
): DecoratedPlaylistLesson[] {
  const query = searchQuery.trim().toLowerCase();

  return decoratedLessons.filter((lesson) => {
    if (query) {
      const matchesTitle = lesson.title.toLowerCase().includes(query);
      const matchesNumber = String(lesson.lessonNumber).includes(query);
      if (!matchesTitle && !matchesNumber) {
        return false;
      }
    }

    if (activeFilter === "done") {
      return lesson.computedStatus === "done";
    }
    if (activeFilter === "in-progress") {
      return lesson.computedStatus === "in-progress";
    }

    return true;
  });
}

function PlaylistLessonRow({
  lesson,
  onOpenLesson,
}: {
  lesson: DecoratedPlaylistLesson;
  onOpenLesson: (lessonId: string) => void;
}) {
  const { t } = useTranslation();
  const lessonNumStr = String(lesson.lessonNumber).padStart(3, "0");
  const isDone = lesson.computedStatus === "done";
  const isCurrent = lesson.isCurrent;

  return (
    <div
      data-lesson-num={lesson.lessonNumber}
      data-status={
        isCurrent
          ? "active"
          : isDone
          ? "done"
          : lesson.computedStatus === "in-progress"
          ? "in-progress"
          : "upcoming"
      }
      data-title={lesson.title}
      onClick={() => onOpenLesson(lesson.id)}
      className={cn(
        "playlist-lesson-card console-row p-2 sm:px-2.5 sm:py-2 rounded-lg flex items-center justify-between gap-3 transition-colors cursor-pointer group border-b border-border/40",
        isCurrent
          ? "bg-surface-subtle/80 border border-brand/40 hover:bg-surface-hover shadow-xs"
          : "hover:bg-surface-hover"
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {/* Index pill */}
        <span
          className={cn(
            "px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-colors shrink-0",
            isCurrent
              ? "bg-brand/15 text-brand border border-brand/40"
              : isDone
              ? "bg-surface-subtle border border-border/80 text-text-dim group-hover:text-status-strong group-hover:border-status-strong/40"
              : "bg-surface-subtle border border-border/80 text-text-dim group-hover:text-brand group-hover:border-brand/40"
          )}
        >
          {lessonNumStr}
        </span>

        {/* Micro Thumbnail */}
        <div
          className={cn(
            "relative w-16 sm:w-20 rounded overflow-hidden bg-surface-subtle shrink-0 aspect-video",
            isCurrent ? "border border-brand/50" : "border border-border/60"
          )}
        >
          {lesson.thumbnailUrl ? (
            <img
              src={lesson.thumbnailUrl}
              alt={lesson.title}
              width={80}
              height={45}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-surface-subtle text-text-muted">
              <Video className="w-4 h-4" />
            </div>
          )}
          <span className="absolute bottom-0.5 right-0.5 px-0.5 rounded text-[8px] font-mono bg-black/90 text-white">
            {formatDuration(lesson.duration)}
          </span>
        </div>

        {/* Text column */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h4
              className={cn(
                "font-heading text-xs sm:text-sm truncate",
                isCurrent ? "font-semibold text-brand" : "font-medium text-text"
              )}
            >
              {lesson.title}
            </h4>
            {isDone && (
              <span
                className="inline-flex items-center text-status-strong shrink-0"
                title={t("drawers.completed")}
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </span>
            )}
          </div>

          {/* Inline precision progress track */}
          <div className="w-full flex items-center gap-2 mt-1">
            <div className="h-1 flex-1 rounded-full bg-surface-subtle border border-border/40 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  isDone
                    ? "bg-status-strong"
                    : isCurrent || lesson.progressPercent > 0
                    ? "bg-brand"
                    : "bg-border/60"
                )}
                style={{ width: `${lesson.progressPercent}%` }}
              />
            </div>
            <span
              className={cn(
                "text-[10px] font-mono",
                isDone
                  ? "text-status-strong font-semibold"
                  : isCurrent || lesson.progressPercent > 0
                  ? "text-brand font-semibold"
                  : "text-text-dim"
              )}
            >
              {lesson.progressPercent}%
            </span>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-text-dim mt-0.5 font-mono">
            {isDone || lesson.displayTimecode > 0 ? (
              <span>
                {formatDuration(lesson.displayTimecode)} /{" "}
                {formatDuration(lesson.duration)}
              </span>
            ) : (
              <span>{formatDuration(lesson.duration)}</span>
            )}
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="shrink-0 flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenLesson(lesson.id);
          }}
          className={cn(
            "btn-open-lesson w-8 h-8 rounded-md flex items-center justify-center transition-all cursor-pointer shadow-xs",
            isCurrent
              ? "border border-brand bg-brand text-brand-fg"
              : isDone
              ? "border border-border/80 bg-surface-subtle text-text hover:border-status-strong hover:text-status-strong hover:bg-surface"
              : "border border-border/80 bg-surface-subtle text-text hover:border-brand hover:text-brand hover:bg-surface"
          )}
          title={t("drawers.openTitle", { title: lesson.title })}
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span className="sr-only">{t("common.open")}</span>
        </button>
      </div>
    </div>
  );
}

function VirtualizedPlaylistList({
  lessons,
  currentLessonId,
  filterKey,
  onOpenLesson,
}: {
  lessons: DecoratedPlaylistLesson[];
  currentLessonId?: string;
  filterKey: string;
  onOpenLesson: (lessonId: string) => void;
}) {
  const { t } = useTranslation();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prevFilterKeyRef = useRef(filterKey);
  const lastScrolledLessonIdRef = useRef<string | null>(null);

  const rowVirtualizer = useVirtualizer({
    count: lessons.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => PLAYLIST_ROW_ESTIMATE_PX,
    overscan: PLAYLIST_VIRTUAL_OVERSCAN,
    initialRect: PLAYLIST_INITIAL_RECT,
    getItemKey: (index) => lessons[index]?.id ?? index,
  });

  // Wait for filters to reset and layout to settle before centering the active lesson
  useEffect(() => {
    if (!currentLessonId || lastScrolledLessonIdRef.current === currentLessonId) return;
    if (filterKey !== "all:") return;
    const activeIndex = lessons.findIndex((lesson) => lesson.id === currentLessonId);
    if (activeIndex < 0) return;

    const frameId = requestAnimationFrame(() => {
      if (!scrollContainerRef.current) return;
      lastScrolledLessonIdRef.current = currentLessonId;
      rowVirtualizer.scrollToIndex(activeIndex, { align: "center" });
    });
    return () => cancelAnimationFrame(frameId);
  }, [currentLessonId, filterKey, lessons, rowVirtualizer]);

  // Reset scroll offset on non-all filters and allow re-centering when returning to "all:"
  useEffect(() => {
    if (prevFilterKeyRef.current === filterKey) return;
    prevFilterKeyRef.current = filterKey;
    if (filterKey !== "all:") {
      lastScrolledLessonIdRef.current = null;
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [filterKey]);

  const virtualItems = rowVirtualizer.getVirtualItems();

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-y-auto overscroll-contain p-2"
      id="playlist-drawer-lessons-list"
    >
      {lessons.length === 0 ? (
        <div
          id="playlist-drawer-empty-notice"
          className="text-center py-12 px-4 space-y-1"
        >
          <p className="font-semibold text-xs text-text">
            {t("drawers.noMatchingTracks")}
          </p>
          <p className="text-[11px] text-text-muted">
            {t("drawers.noMatchingTracksHint")}
          </p>
        </div>
      ) : (
        <div
          className="relative w-full"
          style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
        >
          {virtualItems.map((virtualItem) => {
            const lesson = lessons[virtualItem.index];
            if (!lesson) return null;

            return (
              <div
                key={virtualItem.key}
                data-index={virtualItem.index}
                ref={rowVirtualizer.measureElement}
                className="absolute top-0 left-0 w-full"
                style={{ transform: `translateY(${virtualItem.start}px)` }}
              >
                <PlaylistLessonRow
                  lesson={lesson}
                  onOpenLesson={onOpenLesson}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PlaylistDrawer({
  isOpen,
  onClose,
  courseId,
  courseTitle,
  currentLessonId,
  lessons = [],
}: PlaylistDrawerProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const resolvedCourseTitle = courseTitle ?? t("drawers.coursePlaylist");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<PlaylistFilterType>("all");

  // Reset transient search and filter state whenever the drawer closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setActiveFilter("all");
    }
  }, [isOpen]);

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const decoratedLessons = useMemo(
    () => decoratePlaylistLessons(lessons, currentLessonId),
    [lessons, currentLessonId]
  );

  // Filter lessons by search query and active tab
  const filteredLessons = useMemo(
    () => filterPlaylistLessons(decoratedLessons, searchQuery, activeFilter),
    [decoratedLessons, searchQuery, activeFilter]
  );

  const handleOpenLesson = (lessonId: string) => {
    onClose();
    if (lessonId !== currentLessonId) {
      router.push(`/workspace/${courseId}/${lessonId}`);
    }
  };

  return (
    <div
      id="playlist-drawer-container"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-drawer-title"
      className={cn(
        "fixed inset-0 z-50 overflow-hidden transition-all duration-300",
        isOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
      )}
    >
      {/* Backdrop overlay with blur */}
      <div
        id="playlist-drawer-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-xs transition-opacity duration-300 ease-in-out cursor-pointer",
          isOpen ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Slide-over Drawer Panel */}
      <div
        id="playlist-drawer-panel"
        className={cn(
          "absolute inset-y-0 right-0 w-full max-w-md sm:max-w-lg lg:max-w-xl bg-surface border-l border-border shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Console Header */}
        <div className="px-4 py-3 border-b border-border bg-surface-subtle/50 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <h2
                id="playlist-drawer-title"
                className="font-heading font-bold text-sm sm:text-base text-text truncate"
                title={resolvedCourseTitle}
              >
                {resolvedCourseTitle}
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-surface border border-border text-text-dim shrink-0">
                {t("drawers.videosCount", { count: lessons.length })}
              </span>
            </div>

            <button
              type="button"
              id="close-playlist-drawer-btn"
              onClick={onClose}
              className="w-7 h-7 rounded border border-border hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label={t("drawers.closePlaylist")}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Filter & Search Console Strip */}
          <div className="flex items-center gap-2 pt-0.5">
            <div className="relative flex-1">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-text-dim">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                id="playlist-drawer-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("drawers.searchPlaceholder")}
                className="w-full h-7 pl-7 pr-7 rounded bg-surface border border-border text-xs text-text placeholder:text-text-dim focus:outline-none focus:border-brand transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  id="playlist-drawer-search-clear"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer"
                  title={t("vocabulary.clearSearch")}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className="inline-flex p-0.5 rounded bg-surface border border-border text-[10px] font-mono shrink-0"
              role="tablist"
            >
              <button
                type="button"
                data-filter="all"
                onClick={() => setActiveFilter("all")}
                className={cn(
                  "playlist-filter-chip px-2 py-0.5 rounded cursor-pointer transition-colors",
                  activeFilter === "all"
                    ? "bg-brand text-brand-fg font-bold"
                    : "text-text-muted hover:text-text"
                )}
              >
                {t("drawers.filterAll")}
              </button>
              <button
                type="button"
                data-filter="done"
                onClick={() => setActiveFilter("done")}
                className={cn(
                  "playlist-filter-chip px-2 py-0.5 rounded cursor-pointer transition-colors",
                  activeFilter === "done"
                    ? "bg-brand text-brand-fg font-bold"
                    : "text-text-muted hover:text-text"
                )}
              >
                {t("drawers.filterDone")}
              </button>
              <button
                type="button"
                data-filter="in-progress"
                onClick={() => setActiveFilter("in-progress")}
                className={cn(
                  "playlist-filter-chip px-2 py-0.5 rounded cursor-pointer transition-colors",
                  activeFilter === "in-progress"
                    ? "bg-brand text-brand-fg font-bold"
                    : "text-text-muted hover:text-text"
                )}
              >
                {t("drawers.filterInProgress")}
              </button>
            </div>
          </div>
        </div>

        {/* High-Density Unified Row List (mounted only when drawer is open) */}
        {isOpen ? (
          <VirtualizedPlaylistList
            lessons={filteredLessons}
            currentLessonId={currentLessonId}
            filterKey={`${activeFilter}:${searchQuery}`}
            onOpenLesson={handleOpenLesson}
          />
        ) : null}
      </div>
    </div>
  );
}
