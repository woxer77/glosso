"use client";

import { useTranslation } from "@/modules/i18n";
import type { UserCourseCardData } from "../types/dashboard";
import { CourseCard } from "./course-card";
import { CourseCardSkeleton } from "./course-card-skeleton";
import { EmptyState } from "./empty-state";

interface PlaylistsGridProps {
  courses: UserCourseCardData[];
  isLoading?: boolean;
  isAddingRecommended?: boolean;
  onDeleteRequest: (course: UserCourseCardData) => void;
  onLoadRecommended: () => void;
  onFocusInput: () => void;
}

export function PlaylistsGrid({
  courses,
  isLoading = false,
  isAddingRecommended = false,
  onDeleteRequest,
  onLoadRecommended,
  onFocusInput,
}: PlaylistsGridProps) {
  const { t } = useTranslation();

  return (
    <section id="courses-section" className="w-full py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-border">
          <h2 className="text-lg sm:text-xl font-heading font-bold text-text tracking-tight">
            {t("dashboard.yourCourses")}
          </h2>
        </div>

        {isLoading ? (
          <div
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
            aria-busy="true"
            aria-label={t("dashboard.loadingCourses")}
          >
            {[1, 2, 3].map((idx) => (
              <CourseCardSkeleton key={idx} />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <EmptyState
            onLoadRecommended={onLoadRecommended}
            onFocusInput={onFocusInput}
            isAddingRecommended={isAddingRecommended}
          />
        ) : (
          <div
            id="playlists-grid"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
          >
            {courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onDeleteRequest={onDeleteRequest}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
