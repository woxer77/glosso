"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Play } from "lucide-react";
import { useTranslation } from "@/modules/i18n";
import type { QuickSwitcherLesson } from "../types/workspace";
import { formatDuration } from "../lib/format";
import { computeLessonWindow } from "../lib/lesson-window";

interface QuickSwitcherPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  currentLessonId: string;
  lessons: QuickSwitcherLesson[];
  onOpenPlaylistDrawer?: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

export function QuickSwitcherPopover({
  isOpen,
  onClose,
  courseId,
  currentLessonId,
  lessons,
  onOpenPlaylistDrawer,
  triggerRef,
}: QuickSwitcherPopoverProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const popoverRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLButtonElement>(null);

  const { windowedLessons, total } = computeLessonWindow(lessons, currentLessonId);

  useEffect(() => {
    if (!isOpen || !listRef.current || !activeItemRef.current) return;

    const container = listRef.current;
    const activeEl = activeItemRef.current;

    if (typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({ block: "center", behavior: "instant" });
    } else {
      const targetTop =
        activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
      container.scrollTop = Math.max(0, targetTop);
    }
  }, [isOpen, currentLessonId]);

  useEffect(() => {
    if (!isOpen) return;

    function handleMouseDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      // Prevent double-toggle when clicking the trigger button
      if (
        (triggerRef?.current && triggerRef.current.contains(target)) ||
        target?.closest("#lesson-switcher-btn")
      ) {
        return;
      }

      if (popoverRef.current && !popoverRef.current.contains(target as Node)) {
        onClose();
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  const handleSelectLesson = (lessonId: string) => {
    onClose();
    if (lessonId !== currentLessonId) {
      router.push(`/workspace/${courseId}/${lessonId}`);
    }
  };

  const handleOpenDrawer = () => {
    onClose();
    onOpenPlaylistDrawer?.();
  };

  return (
    <div
      ref={popoverRef}
      id="lesson-switcher-popover"
      role="dialog"
      aria-label={t("workspace.quickSwitcher")}
      className="fixed inset-x-3 top-16 mx-auto w-auto max-w-[420px] max-h-[calc(100dvh-5rem)] sm:absolute sm:inset-x-auto sm:top-full sm:left-1/2 sm:-translate-x-1/2 sm:mt-2 sm:w-[400px] md:w-[420px] sm:max-w-[calc(100vw-2rem)] sm:max-h-[calc(100dvh-5.5rem)] flex flex-col rounded-xl border border-border bg-surface/98 backdrop-blur-xl shadow-2xl shadow-black/60 z-50 text-xs animate-in fade-in zoom-in-95 duration-150 overflow-hidden"
    >
      <div className="shrink-0 px-3 py-2 sm:px-3.5 sm:py-2.5 border-b border-border/70 bg-surface-subtle/30 flex items-center justify-between gap-2">
        <span className="font-semibold text-xs text-text truncate">{t("workspace.playlistVideos")}</span>
        <span className="text-[11px] font-mono text-text-dim shrink-0 whitespace-nowrap">
          <span className="sm:hidden">
            {windowedLessons.length}/{total}
          </span>
          <span className="hidden sm:inline">
            {total > windowedLessons.length
              ? t("workspace.lessonsWindowCount", { shown: windowedLessons.length, total })
              : t("workspace.lessonsTotalCount", { total })}
          </span>
        </span>
      </div>

      <div
        ref={listRef}
        className="flex-1 min-h-0 max-h-64 sm:max-h-72 overflow-y-scroll glosso-always-scrollbar p-1.5 space-y-0.5"
        id="lessons-quick-list"
      >
        {windowedLessons.map((lesson) => {
          const isCurrent = lesson.id === currentLessonId;
          const isCompleted = lesson.isCompleted === true;

          return (
            <button
              key={lesson.id}
              ref={isCurrent ? activeItemRef : undefined}
              type="button"
              data-lesson-id={lesson.id}
              onClick={() => handleSelectLesson(lesson.id)}
              className={
                isCurrent
                  ? "lesson-item w-full flex items-center justify-between px-2.5 py-2.5 sm:py-2 rounded-lg border border-border/80 bg-surface-subtle shadow-xs text-left cursor-pointer group"
                  : "lesson-item w-full flex items-center justify-between px-2.5 py-2.5 sm:py-2 rounded-lg border border-transparent hover:bg-surface-hover/70 transition-colors text-left cursor-pointer group"
              }
            >
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 pr-2">
                {isCompleted ? (
                  <div className="w-4 h-4 flex items-center justify-center shrink-0 text-status-strong">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  </div>
                ) : isCurrent ? (
                  <div className="w-4 h-4 flex items-center justify-center shrink-0 text-text-dim">
                    <Play className="w-3 h-3 fill-current text-text-dim" />
                  </div>
                ) : (
                  <span className="w-4 text-center font-mono text-[11px] text-text-dim/70 shrink-0">
                    {String(lesson.lessonNumber).padStart(2, "0")}
                  </span>
                )}
                <span
                  className={
                    isCurrent
                      ? "lesson-title font-semibold text-xs text-text truncate"
                      : "lesson-title font-medium text-xs text-text-muted group-hover:text-text truncate"
                  }
                >
                  {t("dashboard.lessonItem", {
                    num: String(lesson.lessonNumber).padStart(2, "0"),
                    title: lesson.title,
                  })}
                </span>
              </div>
              <span
                className={
                  isCurrent
                    ? "inline-flex items-center gap-1.5 font-mono text-[11px] text-text-muted shrink-0"
                    : "font-mono text-[11px] text-text-dim shrink-0"
                }
              >
                {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-text-dim animate-pulse" />}
                {formatDuration(lesson.duration)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="shrink-0 p-1.5 border-t border-border/70 bg-surface-subtle/30">
        <button
          type="button"
          id="open-course-drawer-btn"
          onClick={handleOpenDrawer}
          className="w-full py-2 sm:py-1.5 px-3 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <span>{t("workspace.viewAll", { total })}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
