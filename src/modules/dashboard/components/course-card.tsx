"use client";

import Link from "next/link";
import { ArrowRight, Layers, Play, Trash2 } from "lucide-react";
import { YoutubeIcon } from "@/ui/icons/youtube-icon";
import { useTranslation } from "@/modules/i18n";
import type { UserCourseCardData } from "../types/dashboard";

interface CourseCardProps {
  course: UserCourseCardData;
  onDeleteRequest: (course: UserCourseCardData) => void;
}

export function CourseCard({ course, onDeleteRequest }: CourseCardProps) {
  const { t } = useTranslation();
  const activeLessonId = course.lastWatchedLesson?.id || "1";
  const lessonLabel = course.lastWatchedLesson
    ? t("dashboard.lessonItem", {
        num: String(course.lastWatchedLesson.lessonNumber).padStart(2, "0"),
        title: course.lastWatchedLesson.title,
      })
    : t("dashboard.notStartedYet");

  return (
    <article
      className="course-card group flex flex-col rounded-2xl border border-border bg-surface overflow-hidden shadow-sm hover:shadow-xl transition-all duration-200"
      data-course-id={course.courseId}
      data-course-title={course.title}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-surface-subtle">
        {course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-surface-subtle text-text-dim">
            <YoutubeIcon className="w-12 h-12 text-text-dim" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 flex items-center gap-1.5 z-20">
          <div
            className="px-2.5 py-1 rounded-md text-[11px] font-mono font-medium bg-black/75 text-white backdrop-blur-md flex items-center gap-1.5 shadow-xs"
            title={t("dashboard.totalCourseLessons")}
          >
            <Layers className="w-3 h-3 text-text-dim" />
            <span>
              {t(
                course.totalLessons === 1
                  ? "dashboard.lessonCountOne"
                  : "dashboard.lessonCountMany",
                { count: course.totalLessons }
              )}
            </span>
          </div>
        </div>

        <div className="absolute top-3 right-3 z-20">
          <button
            type="button"
            onClick={() => onDeleteRequest(course)}
            className="btn-delete-course w-8 h-8 rounded-lg bg-black/60 hover:bg-status-weak text-white/80 hover:text-white backdrop-blur-md flex items-center justify-center transition-all cursor-pointer opacity-90 sm:opacity-0 group-hover:opacity-100"
            title={t("dashboard.removeCourse")}
            aria-label={t("dashboard.removeCourse")}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <Link
          href={`/workspace/${course.courseId}/${activeLessonId}`}
          className="absolute inset-0 flex items-center justify-center z-10"
          aria-label={t("dashboard.openCourse")}
        >
          <div className="w-12 h-12 rounded-full bg-brand text-brand-fg flex items-center justify-center shadow-xl shadow-black/50 border-t border-white/25 opacity-0 group-hover:opacity-100 group-hover:scale-110 transition-all duration-200">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </div>
        </Link>
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1.5 font-medium text-text-dim">
              <YoutubeIcon className="w-3.5 h-3.5 text-red-500 shrink-0" />
              {course.author || "YouTube"}
            </span>
          </div>

          <h3 className="font-heading font-bold text-base text-text group-hover:text-brand transition-colors line-clamp-1 break-all">
            {course.title}
          </h3>
        </div>

        <div className="rounded-xl bg-surface-subtle/80 p-3.5 border border-border/70 flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="uppercase font-mono tracking-wider text-text-dim font-medium">
              {t("dashboard.lastWatchedLesson")}
            </span>
            <span className="font-mono text-brand font-semibold">{course.progressPercent}%</span>
          </div>

          <p className="text-xs font-medium text-text truncate">
            {lessonLabel}
          </p>

          <div className="w-full h-1.5 bg-border/60 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand rounded-full transition-all duration-500"
              style={{ width: `${course.progressPercent}%` }}
            />
          </div>
        </div>

        <Link
          href={`/workspace/${course.courseId}/${activeLessonId}`}
          className="w-full py-2.5 px-4 rounded-xl bg-surface-subtle hover:bg-brand text-text hover:text-brand-fg border border-border hover:border-brand text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-2xs group/btn"
        >
          <span>{t("dashboard.continueLesson")}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}
