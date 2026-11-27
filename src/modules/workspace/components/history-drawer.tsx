"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Play,
  Video,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useTranslation, type InterfaceLanguageCode, type TranslationKey } from "@/modules/i18n";
import { formatDuration } from "../lib/format";
import type { UserLessonProgressWithDetails } from "../types/workspace";

export interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface HistoryGroup {
  key: string;
  label: string;
  sublabel: string;
  items: UserLessonProgressWithDetails[];
}

const DATE_LOCALES: Record<InterfaceLanguageCode, string> = {
  en: "en-US",
  ru: "ru-RU",
  uk: "uk-UA",
  es: "es-ES",
  de: "de-DE",
  fr: "fr-FR",
};

function groupHistoryByDate(
  items: UserLessonProgressWithDetails[],
  locale: InterfaceLanguageCode,
  t: (key: TranslationKey) => string
): HistoryGroup[] {
  const groupsMap = new Map<string, { label: string; sublabel: string; items: UserLessonProgressWithDetails[] }>();
  const dateLocale = DATE_LOCALES[locale] ?? "en-US";

  const todayStr = new Date().toDateString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();

  for (const item of items) {
    const itemDate = new Date(item.updatedAt);
    const dateKey = `${itemDate.getFullYear()}-${String(itemDate.getMonth() + 1).padStart(2, "0")}-${String(
      itemDate.getDate()
    ).padStart(2, "0")}`;

    if (!groupsMap.has(dateKey)) {
      const isToday = itemDate.toDateString() === todayStr;
      const isYesterday = itemDate.toDateString() === yesterdayStr;

      let label = "";
      let sublabel = "";

      if (isToday) {
        label = t("drawers.today");
        sublabel = itemDate.toLocaleDateString(dateLocale, { month: "short", day: "numeric" });
      } else if (isYesterday) {
        label = t("drawers.yesterday");
        sublabel = itemDate.toLocaleDateString(dateLocale, { month: "short", day: "numeric" });
      } else {
        label = itemDate.toLocaleDateString(dateLocale, { month: "long", day: "numeric" });
        sublabel = itemDate.toLocaleDateString(dateLocale, { weekday: "long" });
      }

      groupsMap.set(dateKey, {
        label,
        sublabel,
        items: [],
      });
    }

    groupsMap.get(dateKey)!.items.push(item);
  }

  return Array.from(groupsMap.entries()).map(([key, val]) => ({
    key,
    label: val.label,
    sublabel: val.sublabel,
    items: val.items,
  }));
}

export function HistoryDrawer({ isOpen, onClose }: HistoryDrawerProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const { data: history = [], isLoading, isError } = useQuery({
    queryKey: ["video-history"],
    queryFn: async () => {
      const response = await apiClient.get<{
        success: boolean;
        data: UserLessonProgressWithDetails[];
      }>("/api/history");
      return response.data.data;
    },
    enabled: isOpen,
    staleTime: 30 * 1000,
  });

  const groups = useMemo(() => groupHistoryByDate(history, locale, t), [history, locale, t]);

  // Set newly fetched groups expanded by default
  useEffect(() => {
    if (groups.length > 0) {
      setExpandedGroups((prev) => {
        const next = { ...prev };
        for (const g of groups) {
          if (next[g.key] === undefined) {
            next[g.key] = true;
          }
        }
        return next;
      });
    }
  }, [groups]);

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  const handleOpenLesson = (courseId: string, lessonId: string) => {
    onClose();
    router.push(`/workspace/${courseId}/${lessonId}`);
  };

  return (
    <div
      id="history-drawer-container"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
      className={cn(
        "fixed inset-0 z-50 overflow-hidden transition-all duration-300",
        isOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
      )}
    >
      {/* Backdrop overlay with blur */}
      <div
        id="history-drawer-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-xs transition-opacity duration-300 ease-in-out cursor-pointer",
          isOpen ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Slide-over Drawer Panel */}
      <div
        id="history-drawer-panel"
        className={cn(
          "absolute inset-y-0 right-0 w-full max-w-md sm:max-w-lg lg:max-w-xl bg-surface border-l border-border shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-border bg-surface-subtle/50 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="w-4 h-4 text-brand shrink-0" />
              <h2
                id="history-drawer-title"
                className="font-heading font-bold text-sm sm:text-base text-text truncate"
              >
                {t("drawers.recentlyWatched")}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                id="close-history-drawer-btn"
                onClick={onClose}
                className="w-7 h-7 rounded border border-border hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label={t("drawers.closeWatchHistory")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content list */}
        <div
          className="flex-1 overflow-y-auto p-2 space-y-3"
          id="history-items-container"
        >
          {isLoading ? (
            <div className="p-3 space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-lg border border-border/70 p-3 bg-surface/50 animate-pulse space-y-2.5"
                >
                  <div className="h-4 bg-surface-subtle rounded w-1/3" />
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-10 rounded bg-surface-subtle shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 bg-surface-subtle rounded w-3/4" />
                      <div className="h-2 bg-surface-subtle rounded w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="text-center py-12 px-4 space-y-2">
              <p className="text-sm font-semibold text-status-weak">
                {t("drawers.failedLoadHistory")}
              </p>
              <p className="text-xs text-text-muted">
                {t("drawers.checkNetwork")}
              </p>
            </div>
          ) : groups.length === 0 ? (
            <div className="text-center py-16 px-4 flex flex-col items-center justify-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-text-muted">
                <Video className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-xs">
                <h3 className="font-heading font-semibold text-sm text-text">
                  {t("drawers.noHistoryTitle")}
                </h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  {t("drawers.noHistoryHint")}
                </p>
              </div>
            </div>
          ) : (
            groups.map((group) => {
              const isExpanded = expandedGroups[group.key] ?? true;

              return (
                <div
                  key={group.key}
                  className="history-day-accordion rounded-lg border border-border/70 bg-surface/50 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    className="history-day-trigger w-full px-3 py-2 bg-surface-subtle/70 hover:bg-surface-hover flex items-center justify-between text-left transition-colors cursor-pointer group"
                    aria-expanded={isExpanded}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-3.5 h-3.5 text-text-dim shrink-0" />
                      <span className="font-heading font-bold text-xs text-text truncate">
                        {group.label}
                      </span>
                      <span className="text-[10px] font-mono text-text-dim">
                        {group.sublabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-mono text-text-dim">
                        {t(group.items.length === 1 ? "drawers.sessionOne" : "drawers.sessionMany", {
                          count: group.items.length,
                        })}
                      </span>
                      <ChevronDown
                        className={cn(
                          "history-day-chevron w-3.5 h-3.5 text-text-dim group-hover:text-text transition-transform duration-200",
                          isExpanded && "rotate-180"
                        )}
                      />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="history-day-content border-t border-border/40 divide-y divide-border/40 p-1 bg-surface">
                      {group.items.map((item) => {
                        const lessonNumberStr = String(
                          item.lesson?.lessonNumber ?? 1
                        ).padStart(3, "0");
                        const duration = item.lesson?.duration ?? 0;
                        const timecode = item.timecode ?? 0;
                        const isCompleted = item.isCompleted;

                        const progressPercent = isCompleted
                          ? 100
                          : duration > 0
                          ? Math.min(100, Math.round((timecode / duration) * 100))
                          : 0;

                        return (
                          <div
                            key={item.id}
                            className="history-card console-row p-2 sm:px-2.5 sm:py-2 rounded-lg hover:bg-surface-hover flex items-center justify-between gap-3 transition-all cursor-pointer group"
                            data-history-id={item.id}
                            data-course-id={item.courseId}
                            data-lesson-num={item.lesson?.lessonNumber}
                            onClick={() =>
                              handleOpenLesson(item.courseId, item.lessonId)
                            }
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <span
                                className={cn(
                                  "px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-surface-subtle border border-border/80 text-text-dim transition-colors shrink-0",
                                  isCompleted
                                    ? "group-hover:text-status-strong group-hover:border-status-strong/40"
                                    : "group-hover:text-brand group-hover:border-brand/40"
                                )}
                              >
                                {lessonNumberStr}
                              </span>

                              <div className="relative w-16 sm:w-20 rounded overflow-hidden bg-surface-subtle shrink-0 aspect-video border border-border/60">
                                {item.lesson?.thumbnailUrl ? (
                                  <img
                                    src={item.lesson.thumbnailUrl}
                                    alt={item.lesson.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-surface-subtle text-text-muted">
                                    <Video className="w-4 h-4" />
                                  </div>
                                )}
                                <span className="absolute bottom-0.5 right-0.5 px-0.5 rounded text-[8px] font-mono bg-black/90 text-white">
                                  {formatDuration(duration)}
                                </span>
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <h4 className="font-heading font-medium text-xs sm:text-sm text-text truncate">
                                    {item.lesson?.title ?? t("drawers.untitledLesson")}
                                  </h4>
                                  {isCompleted && (
                                    <span
                                      className="inline-flex items-center text-status-strong shrink-0"
                                      title={t("drawers.completed")}
                                    >
                                      <Check className="w-3 h-3 stroke-[2.5]" />
                                    </span>
                                  )}
                                </div>

                                {/* Inline precision progress track */}
                                <div className="w-full flex items-center gap-2 mt-1">
                                  <div className="h-1 flex-1 rounded-full bg-surface-subtle border border-border/40 overflow-hidden">
                                    <div
                                      className={cn(
                                        "h-full rounded-full transition-all",
                                        isCompleted
                                          ? "bg-status-strong"
                                          : "bg-brand"
                                      )}
                                      style={{ width: `${progressPercent}%` }}
                                    />
                                  </div>
                                  <span
                                    className={cn(
                                      "text-[10px] font-mono font-semibold",
                                      isCompleted
                                        ? "text-status-strong"
                                        : "text-brand"
                                    )}
                                  >
                                    {progressPercent}%
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 text-[10px] text-text-dim mt-0.5 font-mono min-w-0">
                                  <span className="whitespace-nowrap shrink-0">
                                    {formatDuration(timecode)} /{" "}
                                    {formatDuration(duration)}
                                  </span>
                                  <span className="shrink-0">•</span>
                                  <span className="text-text-dim font-sans truncate min-w-0">
                                    {item.course?.title ?? t("drawers.courseFallback")}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenLesson(item.courseId, item.lessonId);
                                }}
                                className={cn(
                                  "btn-open-lesson w-8 h-8 rounded-md border border-border/80 bg-surface-subtle text-text hover:bg-surface flex items-center justify-center transition-all cursor-pointer",
                                  isCompleted
                                    ? "hover:border-status-strong hover:text-status-strong"
                                    : "hover:border-brand hover:text-brand"
                                )}
                                title={t("drawers.openTitle", {
                                  title: item.lesson?.title ?? t("drawers.untitledLesson"),
                                })}
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span className="sr-only">{t("common.open")}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
