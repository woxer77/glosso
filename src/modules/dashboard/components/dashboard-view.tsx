"use client";

import { useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { QuickTranslateModal, useTranslateStore } from "@/modules/translate";
import { NotesModal, useNotesStore } from "@/modules/notes";
import { SettingsModal } from "@/modules/settings";
import { HistoryDrawer } from "@/modules/workspace";
import { DashboardHeader } from "./dashboard-header";
import { HeroAction } from "./hero-action";
import { PlaylistsGrid } from "./playlists-grid";
import { DeleteDialog } from "./delete-dialog";
import {
  getCourseToastMessage,
  useCoursesQuery,
  useAddCourseMutation,
  useDeleteCourseMutation,
} from "../api/dashboard-api";
import { validateCourseUrl } from "../lib/validation";
import type { UserCourseCardData } from "../types/dashboard";

export function resolveYoutubePlaylistId(url: string): string | null {
  const parsed = validateCourseUrl(url);
  if (!parsed.isValid || !parsed.id) {
    return null;
  }
  return parsed.isPlaylist ? parsed.id : `video:${parsed.id}`;
}

export function isCourseAlreadyEnrolled(
  url: string,
  courses: Pick<UserCourseCardData, "youtubePlaylistId">[]
): boolean {
  const targetPlaylistId = resolveYoutubePlaylistId(url);
  if (!targetPlaylistId) {
    return false;
  }
  return courses.some((course) => course.youtubePlaylistId === targetPlaylistId);
}

function DashboardContent({ userEmail = "" }: { userEmail?: string }) {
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

  const handleAddCourse = async (url: string): Promise<boolean> => {
    const existingPlaylistId = resolveYoutubePlaylistId(url);
    if (
      existingPlaylistId &&
      courses.some((course) => course.youtubePlaylistId === existingPlaylistId)
    ) {
      toast.info(getCourseToastMessage("duplicate", existingPlaylistId));
      return false;
    }

    const data = await addCourseMutation.mutateAsync(url);
    if (data.alreadyEnrolled) {
      toast.info(getCourseToastMessage("duplicate", data.course.youtubePlaylistId));
      return false;
    }

    return true;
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
        userEmail={userEmail}
        onOpenTranslate={() => useTranslateStore.getState().open()}
        onOpenNotes={() => useNotesStore.getState().open()}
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
          isAddingRecommended={addCourseMutation.isPending}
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

      <NotesModal />
    </>
  );
}

export function DashboardView({ userEmail = "" }: { userEmail?: string } = {}) {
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
      <DashboardContent userEmail={userEmail} />
    </QueryClientProvider>
  );
}
