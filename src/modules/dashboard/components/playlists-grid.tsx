"use client";

import { useState } from "react";
import { Inbox, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserCourseCardData } from "../types/dashboard";
import { CourseCard } from "./course-card";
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
  const [viewMode, setViewMode] = useState<"grid" | "empty">("grid");

  return (
    <section id="courses-section" className="w-full py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-3 border-b border-border">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-heading font-bold text-text tracking-tight">
              Your Learning Courses
            </h2>
            {courses.length > 0 && (
              <span className="px-2 py-0.5 rounded text-xs font-mono bg-surface-subtle border border-border text-text-dim">
                {courses.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs text-text-dim mr-1 hidden md:inline">View Mode:</span>
            <div
              className="inline-flex p-1 rounded-xl bg-surface border border-border shadow-2xs"
              role="tablist"
            >
              <button
                type="button"
                id="tab-view-grid"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5",
                  viewMode === "grid"
                    ? "bg-brand text-brand-fg shadow-2xs"
                    : "text-text-muted hover:text-text hover:bg-surface-hover"
                )}
                role="tab"
                aria-selected={viewMode === "grid"}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Courses Grid</span>
              </button>

              <button
                type="button"
                id="tab-view-empty"
                onClick={() => setViewMode("empty")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5",
                  viewMode === "empty"
                    ? "bg-brand text-brand-fg shadow-2xs"
                    : "text-text-muted hover:text-text hover:bg-surface-hover"
                )}
                role="tab"
                aria-selected={viewMode === "empty"}
              >
                <Inbox className="w-3.5 h-3.5" />
                <span>Empty State</span>
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border bg-surface aspect-video animate-pulse"
              />
            ))}
          </div>
        ) : viewMode === "empty" || courses.length === 0 ? (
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
