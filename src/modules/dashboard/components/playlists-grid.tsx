"use client";

import type { UserCourseCardData } from "../types/dashboard";
import { CourseCard } from "./course-card";
import { CourseCardSkeleton } from "./course-card-skeleton";
import { EmptyState } from "./empty-state";

interface PlaylistsGridProps {
  courses: UserCourseCardData[];
  isLoading?: boolean;
  onDeleteRequest: (course: UserCourseCardData) => void;
  onLoadRecommended: () => void;
  onFocusInput: () => void;
}

export function PlaylistsGrid({
  courses,
  isLoading = false,
  onDeleteRequest,
  onLoadRecommended,
  onFocusInput,
}: PlaylistsGridProps) {
  return (
    <section id="courses-section" className="w-full py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-border">
          <h2 className="text-lg sm:text-xl font-heading font-bold text-text tracking-tight">
            Your Learning Courses
          </h2>
        </div>

        {isLoading ? (
          <div
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
            aria-busy="true"
            aria-label="Loading courses"
          >
            {[1, 2, 3].map((idx) => (
              <CourseCardSkeleton key={idx} />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <EmptyState
            onLoadRecommended={onLoadRecommended}
            onFocusInput={onFocusInput}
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
