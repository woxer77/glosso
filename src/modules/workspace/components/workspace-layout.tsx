"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, PlayCircle, Quote } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  WORKSPACE_STORAGE_KEYS,
  clampDimension,
  readStoredDimension,
  writeStoredDimension,
} from "@/modules/workspace/lib/layout-storage";
import { ResizeDivider } from "./resize-divider";
import { StudioHeader } from "./studio-header";
import { ExpressionsPlaceholder } from "./expressions-placeholder";
import { CenterPlaceholder } from "./center-placeholder";
import { PlayerCenter } from "./player-center";
import { WordsPlaceholder } from "./words-placeholder";
import {
  MIN_PANEL_WIDTH,
  MAX_PANEL_WIDTH,
  DEFAULT_PANEL_WIDTH,
} from "../constants/layout";
import type { WorkspaceLessonData } from "../types/workspace";
import type { HighlightVocabularyItem } from "../lib/vocabulary-highlight";

interface WorkspaceLayoutProps {
  courseId: string;
  lessonId: string;
  userEmail?: string;
  data?: WorkspaceLessonData;
  isLoading?: boolean;
  leftPanel?: React.ReactNode;
  centerPanel?: React.ReactNode;
  rightPanel?: React.ReactNode;
  onOpenPlaylistDrawer?: () => void;
  onOpenHistory?: () => void;
  onOpenTranslate?: () => void;
  onOpenNotes?: () => void;
  onOpenSettings?: () => void;
  nativeLangLabel?: string;
  speechLang?: string;
  vocabularyItems?: readonly HighlightVocabularyItem[];
  onAddVocabulary?: (item: {
    text: string;
    type: "word" | "expression";
    contextSentence: string;
  }) => void;
}

export function WorkspaceLayout({
  courseId,
  lessonId,
  userEmail,
  data,
  isLoading = false,
  leftPanel,
  centerPanel,
  rightPanel,
  onOpenPlaylistDrawer,
  onOpenHistory,
  onOpenTranslate,
  onOpenNotes,
  onOpenSettings,
  nativeLangLabel,
  speechLang,
  vocabularyItems,
  onAddVocabulary,
}: WorkspaceLayoutProps) {
  const [leftWidth, setLeftWidth] = useState(DEFAULT_PANEL_WIDTH);
  const [rightWidth, setRightWidth] = useState(DEFAULT_PANEL_WIDTH);
  const leftWidthRef = useRef(DEFAULT_PANEL_WIDTH);
  const rightWidthRef = useRef(DEFAULT_PANEL_WIDTH);
  const [isResizing, setIsResizing] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<"center" | "expressions" | "words">("center");

  useEffect(() => {
    const storedLeft = readStoredDimension(
      WORKSPACE_STORAGE_KEYS.leftWidth,
      DEFAULT_PANEL_WIDTH,
      MIN_PANEL_WIDTH,
      MAX_PANEL_WIDTH
    );
    const storedRight = readStoredDimension(
      WORKSPACE_STORAGE_KEYS.rightWidth,
      DEFAULT_PANEL_WIDTH,
      MIN_PANEL_WIDTH,
      MAX_PANEL_WIDTH
    );
    leftWidthRef.current = storedLeft;
    rightWidthRef.current = storedRight;
    setLeftWidth(storedLeft);
    setRightWidth(storedRight);
  }, []);

  const handleLeftResize = useCallback((delta: number) => {
    const next = clampDimension(
      leftWidthRef.current + delta,
      MIN_PANEL_WIDTH,
      MAX_PANEL_WIDTH
    );
    if (next === leftWidthRef.current) return;
    leftWidthRef.current = next;
    setLeftWidth(next);
    writeStoredDimension(WORKSPACE_STORAGE_KEYS.leftWidth, next);
  }, []);

  const handleRightResize = useCallback((delta: number) => {
    const next = clampDimension(
      rightWidthRef.current - delta,
      MIN_PANEL_WIDTH,
      MAX_PANEL_WIDTH
    );
    if (next === rightWidthRef.current) return;
    rightWidthRef.current = next;
    setRightWidth(next);
    writeStoredDimension(WORKSPACE_STORAGE_KEYS.rightWidth, next);
  }, []);

  const currentLesson = data?.lesson;
  const isLessonLoading = isLoading || !currentLesson;

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-bg text-text relative select-none md:select-auto">
      <StudioHeader
        courseId={courseId}
        courseTitle={data?.course?.title}
        currentLesson={currentLesson}
        allLessons={data?.allLessons}
        isLoading={isLessonLoading}
        userEmail={userEmail}
        onOpenTranslate={onOpenTranslate}
        onOpenNotes={onOpenNotes}
        onOpenHistory={onOpenHistory}
        onOpenPlaylistDrawer={onOpenPlaylistDrawer}
        onOpenSettings={onOpenSettings}
      />

      <div className="xl:hidden border-b border-border bg-surface px-4 py-2.5 flex items-center justify-center shrink-0 z-30">
        <nav className="grid grid-cols-3 gap-1.5 w-full max-w-3xl p-1 rounded-xl bg-surface-subtle border border-border text-xs font-semibold" aria-label="Mobile Studio Sections">
          <button
            type="button"
            id="mobile-tab-expressions"
            onClick={() => setActiveMobileTab("expressions")}
            className={cn(
              "py-2 px-1.5 sm:px-3 min-w-0 rounded-lg text-center font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2",
              activeMobileTab === "expressions"
                ? "bg-brand text-brand-fg shadow-xs"
                : "text-text-muted hover:text-text hover:bg-surface"
            )}
          >
            <Quote className="w-4 h-4 shrink-0" />
            <span className="truncate">Expressions</span>
          </button>

          <button
            type="button"
            id="mobile-tab-center"
            onClick={() => setActiveMobileTab("center")}
            className={cn(
              "py-2 px-1.5 sm:px-3 min-w-0 rounded-lg text-center font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2",
              activeMobileTab === "center"
                ? "bg-brand text-brand-fg shadow-xs"
                : "text-text-muted hover:text-text hover:bg-surface"
            )}
          >
            <PlayCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">Studio</span>
          </button>

          <button
            type="button"
            id="mobile-tab-words"
            onClick={() => setActiveMobileTab("words")}
            className={cn(
              "py-2 px-1.5 sm:px-3 min-w-0 rounded-lg text-center font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2",
              activeMobileTab === "words"
                ? "bg-brand text-brand-fg shadow-xs"
                : "text-text-muted hover:text-text hover:bg-surface"
            )}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="truncate">Words</span>
          </button>
        </nav>
      </div>

      <main className="flex-1 min-h-0 flex w-full overflow-hidden relative">
        <div
          id="expressions-col"
          style={{ "--panel-width": `${leftWidth}px` } as React.CSSProperties}
          className={cn(
            "h-full min-w-0 xl:min-w-[240px] xl:max-w-[500px] xl:w-[var(--panel-width)] xl:shrink-0 xl:grow-0 overflow-hidden relative",
            activeMobileTab === "expressions" ? "flex flex-1 w-full max-w-none" : "hidden xl:flex"
          )}
        >
          {leftPanel || <ExpressionsPlaceholder />}
        </div>

        <ResizeDivider
          id="left-resize-divider"
          direction="vertical"
          className="border-r"
          title="Drag to resize Expressions panel width"
          onResize={handleLeftResize}
          onResizeStart={() => setIsResizing(true)}
          onResizeEnd={() => setIsResizing(false)}
        />

        <div
          id="center-col"
          className={cn(
            "min-w-0 h-full flex flex-col overflow-hidden relative",
            isResizing && "pointer-events-none select-none",
            activeMobileTab === "center" ? "flex flex-1 w-full" : "hidden xl:flex xl:flex-1"
          )}
        >
          {isResizing && (
            <div className="absolute inset-0 z-50 pointer-events-auto cursor-col-resize select-none" />
          )}
          {centerPanel ||
            (!isLessonLoading && currentLesson ? (
              <PlayerCenter
                courseId={courseId}
                lesson={currentLesson}
                sentences={data?.sentences ?? []}
                lastTimecode={data?.lastTimecode}
                nativeLangLabel={nativeLangLabel}
                speechLang={speechLang}
                vocabularyItems={vocabularyItems}
                onAddVocabulary={onAddVocabulary}
              />
            ) : (
              <CenterPlaceholder isLoading={isLessonLoading} />
            ))}
        </div>

        <ResizeDivider
          id="right-resize-divider"
          direction="vertical"
          className="border-l"
          title="Drag to resize Vocabulary panel width"
          onResize={handleRightResize}
          onResizeStart={() => setIsResizing(true)}
          onResizeEnd={() => setIsResizing(false)}
        />

        <div
          id="words-col"
          style={{ "--panel-width": `${rightWidth}px` } as React.CSSProperties}
          className={cn(
            "h-full min-w-0 xl:min-w-[240px] xl:max-w-[500px] xl:w-[var(--panel-width)] xl:shrink-0 xl:grow-0 overflow-hidden relative",
            activeMobileTab === "words" ? "flex flex-1 w-full max-w-none" : "hidden xl:flex"
          )}
        >
          {rightPanel || <WordsPlaceholder />}
        </div>
      </main>
    </div>
  );
}
