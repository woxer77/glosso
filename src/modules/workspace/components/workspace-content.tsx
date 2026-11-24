"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { ExpressionsPanel, WordsPanel } from "@/modules/vocabulary";
import { QuickTranslateModal, useTranslateStore } from "@/modules/translate";
import { SettingsModal } from "@/modules/settings";
import { useWorkspaceLessonQuery } from "../api/workspace-api";
import { HistoryDrawer } from "./history-drawer";
import { PlaylistDrawer } from "./playlist-drawer";
import { WorkspaceLayout } from "./workspace-layout";
import { HotkeysModal } from "./hotkeys-modal";

export interface WorkspaceContentProps {
  courseId: string;
  lessonId: string;
}

export function WorkspaceContent({ courseId, lessonId }: WorkspaceContentProps) {
  const { data, isLoading, error } = useWorkspaceLessonQuery(lessonId, courseId);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHotkeysOpen, setIsHotkeysOpen] = useState(false);

  // Global '?' key listener for hotkeys cheatsheet
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (!isInput && e.key === "?") {
        e.preventDefault();
        setIsHotkeysOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const playlistLessons = useMemo(() => {
    if (!data?.allLessons) return [];
    return data.allLessons.map((lesson) => ({
      ...lesson,
      timecode: lesson.id === lessonId ? data.lastTimecode : undefined,
    }));
  }, [data?.allLessons, data?.lastTimecode, lessonId]);

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-bg text-text">
        <Loader2 className="w-8 h-8 animate-spin text-brand mb-3" />
        <p className="text-sm font-medium text-text-muted">Loading workspace lesson...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-bg text-text p-4">
        <div className="max-w-md w-full p-6 rounded-2xl border border-border bg-surface text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-xl bg-status-weak/15 text-status-weak flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-heading font-bold text-text">Failed to load lesson</h2>
            <p className="text-xs text-text-muted mt-1">
              The requested lesson or course could not be loaded. Please return to your dashboard.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand text-brand-fg text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <WorkspaceLayout
        courseId={courseId}
        lessonId={lessonId}
        data={data}
        leftPanel={<ExpressionsPanel />}
        rightPanel={<WordsPanel />}
        onOpenTranslate={() => useTranslateStore.getState().open()}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenPlaylistDrawer={() => setIsPlaylistOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />
      <PlaylistDrawer
        isOpen={isPlaylistOpen}
        onClose={() => setIsPlaylistOpen(false)}
        courseId={courseId}
        courseTitle={data.course.title}
        currentLessonId={lessonId}
        lessons={playlistLessons}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
      <HotkeysModal
        isOpen={isHotkeysOpen}
        onClose={() => setIsHotkeysOpen(false)}
      />
      <QuickTranslateModal />
    </>
  );
}
