"use client";

import { useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { QuickTranslateModal, useTranslateStore } from "@/modules/translate";
import { SettingsModal } from "@/modules/settings";
import { HistoryDrawer } from "@/modules/workspace";
import { DashboardHeader } from "./dashboard-header";
import { HeroAction } from "./hero-action";
import { PlaylistsGrid } from "./playlists-grid";
import { DeleteDialog } from "./delete-dialog";
import {
  useCoursesQuery,
  useAddCourseMutation,
  useDeleteCourseMutation,
} from "../api/dashboard-api";
import type { UserCourseCardData } from "../types/dashboard";

function DashboardContent() {
  const [courseToDelete, setCourseToDelete] = useState<UserCourseCardData | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: courses = [], isLoading } = useCoursesQuery();
  const addCourseMutation = useAddCourseMutation();
  const deleteCourseMutation = useDeleteCourseMutation();

  const handleFocusInput = () => {
    inputRef.current?.focus();
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleAddCourse = (url: string) => {
    addCourseMutation.mutate(url);
  };

  const handleConfirmDelete = () => {
    if (!courseToDelete) return;
    deleteCourseMutation.mutate(courseToDelete.courseId, {
      onSettled: () => setCourseToDelete(null),
    });
  };

  return (
    <>
      <DashboardHeader
        onOpenTranslate={() => useTranslateStore.getState().open()}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="flex-1 flex flex-col pb-16">
        <HeroAction
          onAddCourse={handleAddCourse}
          isSubmitting={addCourseMutation.isPending}
          inputRef={inputRef}
        />

        <PlaylistsGrid
          courses={courses}
          isLoading={isLoading}
          onDeleteRequest={(course) => setCourseToDelete(course)}
          onLoadRecommended={() =>
            handleAddCourse("https://www.youtube.com/playlist?list=PLD6SPjEPomaustGSgYNsn3V62BTQeH85X")
          }
          onFocusInput={handleFocusInput}
        />
      </main>

      <DeleteDialog
        isOpen={Boolean(courseToDelete)}
        course={courseToDelete}
        onClose={() => setCourseToDelete(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={deleteCourseMutation.isPending}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <QuickTranslateModal />
    </>
  );
}

export function DashboardView() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <DashboardContent />
    </QueryClientProvider>
  );
}
