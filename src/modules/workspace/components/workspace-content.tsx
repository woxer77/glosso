"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { ExpressionsPanel, WordsPanel, useAddVocabularyMutation } from "@/modules/vocabulary";
import { QuickTranslateModal, useTranslateStore } from "@/modules/translate";
import { SettingsModal } from "@/modules/settings";
import { useWorkspaceLessonQuery } from "../api/workspace-api";
import {
  resolveNativeTranslationLabel,
  resolveSpeechLang,
} from "../lib/language";
import {
  VOLUME_HOTKEY_STEP,
  isCtrlAltKeyHotkey,
  isCtrlSpaceHotkey,
} from "../constants/hotkeys";
import { usePlayerStore } from "../store/player-store";
import { HistoryDrawer } from "./history-drawer";
import { PlaylistDrawer } from "./playlist-drawer";
import { WorkspaceLayout } from "./workspace-layout";
import { HotkeysModal } from "./hotkeys-modal";

export interface WorkspaceContentProps {
  courseId: string;
  lessonId: string;
  userEmail?: string;
}

export function WorkspaceContent({
  courseId,
  lessonId,
  userEmail,
}: WorkspaceContentProps) {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useWorkspaceLessonQuery(lessonId, courseId);
  const { data: userSettings } = useQuery({
    queryKey: ["user-settings"],
    queryFn: async () => {
      const res = await apiClient.get<{
        settings?: { nativeLang?: string; targetLang?: string };
        nativeLang?: string;
        targetLang?: string;
      }>("/api/settings");
      return res.data?.settings ?? res.data;
    },
  });
  const { mutate: addVocabulary } = useAddVocabularyMutation();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHotkeysOpen, setIsHotkeysOpen] = useState(false);
  const [isAddExpressionOpen, setIsAddExpressionOpen] = useState(false);
  const [isAddWordOpen, setIsAddWordOpen] = useState(false);

  // Global studio hotkeys work regardless of input focus (except '?' cheatsheet toggle)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCtrlSpaceHotkey(e)) {
        e.preventDefault();
        usePlayerStore.getState().togglePlay();
        return;
      }

      if (isCtrlAltKeyHotkey(e, "ArrowLeft")) {
        e.preventDefault();
        usePlayerStore.getState().rewind();
        return;
      }

      if (isCtrlAltKeyHotkey(e, "ArrowRight")) {
        e.preventDefault();
        usePlayerStore.getState().forward();
        return;
      }

      if (isCtrlAltKeyHotkey(e, "ArrowUp")) {
        e.preventDefault();
        const { volume, setVolume } = usePlayerStore.getState();
        setVolume(Math.min(100, volume + VOLUME_HOTKEY_STEP));
        return;
      }

      if (isCtrlAltKeyHotkey(e, "ArrowDown")) {
        e.preventDefault();
        const { volume, setVolume } = usePlayerStore.getState();
        setVolume(Math.max(0, volume - VOLUME_HOTKEY_STEP));
        return;
      }

      if (isCtrlAltKeyHotkey(e, "KeyQ")) {
        e.preventDefault();
        setIsAddWordOpen(false);
        setIsAddExpressionOpen((prev) => !prev);
        return;
      }

      if (isCtrlAltKeyHotkey(e, "KeyE")) {
        e.preventDefault();
        setIsAddExpressionOpen(false);
        setIsAddWordOpen((prev) => !prev);
        return;
      }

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
      timecode: lesson.id === lessonId ? data.lastTimecode : lesson.timecode,
    }));
  }, [data?.allLessons, data?.lastTimecode, lessonId]);

  const nativeLangLabel = useMemo(
    () => resolveNativeTranslationLabel(userSettings?.nativeLang),
    [userSettings?.nativeLang]
  );
  const speechLang = useMemo(
    () => resolveSpeechLang(userSettings?.targetLang),
    [userSettings?.targetLang]
  );

  const handleAddVocabulary = useCallback(
    (item: { text: string; type: "word" | "expression"; contextSentence: string }) => {
      addVocabulary(item);
    },
    [addVocabulary]
  );

  if (!isLoading && (error || !data)) {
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
        userEmail={userEmail}
        data={data}
        isLoading={isLoading}
        leftPanel={
          <ExpressionsPanel
            isAddModalOpen={isAddExpressionOpen}
            onAddModalOpenChange={setIsAddExpressionOpen}
          />
        }
        rightPanel={
          <WordsPanel
            isAddModalOpen={isAddWordOpen}
            onAddModalOpenChange={setIsAddWordOpen}
          />
        }
        onOpenTranslate={() => useTranslateStore.getState().open()}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenPlaylistDrawer={() => setIsPlaylistOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        nativeLangLabel={nativeLangLabel}
        speechLang={speechLang}
        onAddVocabulary={handleAddVocabulary}
      />
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />
      <PlaylistDrawer
        isOpen={isPlaylistOpen}
        onClose={() => setIsPlaylistOpen(false)}
        courseId={courseId}
        courseTitle={data?.course?.title}
        currentLessonId={lessonId}
        lessons={playlistLessons}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => {
          setIsSettingsOpen(false);
          void queryClient.invalidateQueries({ queryKey: ["user-settings"] });
        }}
      />
      <HotkeysModal
        isOpen={isHotkeysOpen}
        onClose={() => setIsHotkeysOpen(false)}
      />
      <QuickTranslateModal />
    </>
  );
}
