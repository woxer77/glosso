"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  Languages,
  StickyNote,
} from "lucide-react";
import { useTranslation } from "@/modules/i18n";
import { QuickSwitcherPopover } from "./quick-switcher-popover";
import { StudioProfileMenu } from "./studio-profile-menu";
import type { StudioLessonItem } from "../types/workspace";

interface StudioHeaderProps {
  courseId: string;
  courseTitle?: string;
  currentLesson?: StudioLessonItem;
  allLessons?: StudioLessonItem[];
  isLoading?: boolean;
  userEmail?: string;
  onOpenTranslate?: () => void;
  onOpenNotes?: () => void;
  onOpenHistory?: () => void;
  onOpenPlaylistDrawer?: () => void;
  onOpenSettings?: () => void;
}

export function StudioHeader({
  courseId,
  courseTitle,
  currentLesson,
  allLessons = [],
  isLoading = false,
  userEmail,
  onOpenTranslate,
  onOpenNotes,
  onOpenHistory,
  onOpenPlaylistDrawer,
  onOpenSettings,
}: StudioHeaderProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const switcherBtnRef = useRef<HTMLButtonElement>(null);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [inputLessonNumber, setInputLessonNumber] = useState(
    String(currentLesson?.lessonNumber ?? 1)
  );

  useEffect(() => {
    if (currentLesson) {
      setInputLessonNumber(String(currentLesson.lessonNumber));
    }
  }, [currentLesson?.lessonNumber]);

  const currentIndex = allLessons.findIndex((l) => l.id === currentLesson?.id);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < allLessons.length - 1
      ? allLessons[currentIndex + 1]
      : null;

  const handleJumpToLesson = (num: number) => {
    const target = allLessons.find((l) => l.lessonNumber === num);
    if (target && target.id !== currentLesson?.id) {
      router.push(`/workspace/${courseId}/${target.id}`);
    } else {
      setInputLessonNumber(String(currentLesson?.lessonNumber ?? 1));
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const parsed = parseInt(inputLessonNumber, 10);
      if (!Number.isNaN(parsed)) {
        handleJumpToLesson(parsed);
      }
    }
  };

  const isLessonLoading = isLoading || !currentLesson;
  const lessonLabel = currentLesson
    ? t("dashboard.lessonItem", {
        num: String(currentLesson.lessonNumber).padStart(2, "0"),
        title: currentLesson.title,
      })
    : "";

  return (
    <header className="h-14 sm:h-16 border-b border-border bg-surface px-2.5 sm:px-4 lg:px-5 flex items-center justify-between gap-1.5 sm:gap-2 lg:gap-4 shrink-0 z-40 relative select-none">
      <div className="flex items-center gap-1.5 sm:gap-2.5 lg:gap-4 shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2 cursor-pointer" title={t("workspace.returnToDashboard")}>
          <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center text-brand-fg shadow-sm">
            <Headphones className="w-4 h-4" />
          </div>
          <span className="font-heading font-extrabold text-base lg:text-lg tracking-tight text-text hidden md:inline-block">
            GLOSSO
          </span>
        </Link>

        <div className="h-5 w-[1px] bg-border mx-0.5 lg:mx-1 hidden lg:block" />

        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border border-border bg-surface-subtle hover:bg-surface-hover text-text-muted hover:text-text text-xs font-semibold transition-colors cursor-pointer"
          title={t("workspace.backToDashboard")}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">{t("workspace.dashboard")}</span>
        </Link>
      </div>

      <div
        className="flex flex-1 sm:flex-initial sm:inline-flex items-center p-0.5 sm:p-1 rounded-xl border border-border bg-surface shadow-xs min-w-0 max-w-full sm:max-w-xl mx-auto"
        aria-busy={isLessonLoading}
      >
        <button
          type="button"
          id="prev-lesson-btn"
          disabled={isLessonLoading || !prevLesson}
          onClick={() => prevLesson && router.push(`/workspace/${courseId}/${prevLesson.id}`)}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          title={t("workspace.previousLesson")}
          aria-label={t("workspace.previousLesson")}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-border/80 my-auto shrink-0 mx-0.5" />

        <div className="relative min-w-0 flex-1 sm:flex-initial sm:w-[190px] md:w-[240px] lg:w-[300px] xl:w-[320px]" id="lesson-switcher-container">
          <button
            ref={switcherBtnRef}
            type="button"
            id="lesson-switcher-btn"
            disabled={isLessonLoading}
            onClick={() => setIsSwitcherOpen((prev) => !prev)}
            className="w-full flex items-center justify-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-1.5 rounded-lg hover:bg-surface-hover transition-all cursor-pointer min-w-0 group disabled:pointer-events-none disabled:opacity-80"
            aria-expanded={!isLessonLoading && isSwitcherOpen}
            aria-haspopup="dialog"
            title={
              isLessonLoading
                ? t("workspace.loadingLessonDetails")
                : courseTitle
                  ? t("workspace.courseLessonsHint", { title: courseTitle })
                  : t("workspace.clickToViewLessons")
            }
          >
            {isLessonLoading ? (
              <span
                id="studio-header-title-skeleton"
                className="h-5 w-full max-w-40 sm:max-w-56 rounded bg-surface-subtle animate-pulse inline-block"
                aria-label={t("workspace.loadingLessonTitle")}
              />
            ) : (
              <span id="current-lesson-title" className="font-semibold text-xs sm:text-sm text-text truncate text-center min-w-0">
                {lessonLabel}
              </span>
            )}
            <ChevronDown
              id="lesson-switcher-chevron"
              className={`w-3.5 h-3.5 text-text-muted group-hover:text-text transition-transform shrink-0 ${
                !isLessonLoading && isSwitcherOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {!isLessonLoading && (
            <QuickSwitcherPopover
              isOpen={isSwitcherOpen}
              onClose={() => setIsSwitcherOpen(false)}
              courseId={courseId}
              currentLessonId={currentLesson?.id ?? ""}
              lessons={allLessons}
              onOpenPlaylistDrawer={onOpenPlaylistDrawer}
              triggerRef={switcherBtnRef}
            />
          )}
        </div>

        <div className="hidden sm:block w-px h-4 bg-border/80 my-auto shrink-0 mx-0.5" />

        <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-transparent shrink-0">
          {isLessonLoading ? (
            <div
              id="studio-header-counter-skeleton"
              className="flex items-center gap-1.5"
              aria-hidden="true"
            >
              <span className="w-14 sm:w-16 h-6 rounded bg-surface-subtle animate-pulse inline-block" />
              <span className="w-8 h-3.5 rounded bg-surface-subtle animate-pulse inline-block" />
            </div>
          ) : (
            <>
              <input
                type="text"
                id="lesson-number-input"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                value={inputLessonNumber}
                onChange={(e) => setInputLessonNumber(e.target.value.replace(/\D/g, ""))}
                onKeyDown={handleInputKeyDown}
                onBlur={() => {
                  const parsed = parseInt(inputLessonNumber, 10);
                  if (!Number.isNaN(parsed)) handleJumpToLesson(parsed);
                }}
                className="w-14 sm:w-16 h-6 text-center rounded bg-transparent hover:bg-surface-hover/60 focus:bg-surface-hover/80 text-text text-xs font-bold border border-border/70 hover:border-border focus:border-brand focus:outline-none tracking-wide transition-colors"
                aria-label={t("workspace.currentLessonNumber")}
                title={t("workspace.jumpToLessonNumber")}
              />
              <span className="text-xs text-text-dim font-medium whitespace-nowrap">
                {t("workspace.ofTotal", { total: allLessons.length || 1 })}
              </span>
            </>
          )}
        </div>

        <div className="w-px h-4 bg-border/80 my-auto shrink-0 mx-0.5" />

        <button
          type="button"
          id="next-lesson-btn"
          disabled={isLessonLoading || !nextLesson}
          onClick={() => nextLesson && router.push(`/workspace/${courseId}/${nextLesson.id}`)}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
          title={t("workspace.nextLesson")}
          aria-label={t("workspace.nextLesson")}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <button
          type="button"
          id="header-translate-btn"
          onClick={onOpenTranslate}
          className="hidden sm:flex w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text items-center justify-center transition-colors cursor-pointer"
          title="Quick Translate (Alt+T / Ctrl+Alt+T)"
          aria-label={t("profile.quickTranslate")}
        >
          <Languages className="w-4 h-4" />
        </button>

        <button
          type="button"
          id="header-notes-btn"
          onClick={onOpenNotes}
          className="hidden sm:flex w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text items-center justify-center transition-colors cursor-pointer"
          title={`${t("profile.notes")} (Alt+N / Ctrl+Alt+N)`}
          aria-label={t("profile.notes")}
        >
          <StickyNote className="w-4 h-4" />
        </button>

        <button
          type="button"
          id="header-history-btn"
          onClick={onOpenHistory}
          className="hidden sm:flex w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text items-center justify-center transition-colors cursor-pointer"
          title={t("profile.watchHistory")}
          aria-label={t("profile.watchHistory")}
        >
          <Clock className="w-4 h-4" />
        </button>

        <div className="h-5 w-[1px] bg-border mx-0.5 sm:mx-1 hidden sm:block" />

        <StudioProfileMenu
          userEmail={userEmail}
          onOpenSettings={onOpenSettings}
          onOpenTranslate={onOpenTranslate}
          onOpenNotes={onOpenNotes}
          onOpenHistory={onOpenHistory}
        />
      </div>
    </header>
  );
}
