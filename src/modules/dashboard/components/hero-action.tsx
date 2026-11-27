"use client";

import { useRef, useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { YoutubeIcon } from "@/ui/icons/youtube-icon";
import { Button, Input } from "@/components/ui";
import { useTranslation } from "@/modules/i18n";
import { RECOMMENDATIONS } from "../constants/recommendations";
import { validateCourseUrl } from "../lib/validation";

interface HeroActionProps {
  onAddCourse: (url: string) => Promise<boolean | void> | boolean | void;
  isSubmitting?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function HeroAction({
  onAddCourse,
  isSubmitting = false,
  inputRef,
}: HeroActionProps) {
  const { t } = useTranslation();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | undefined>();
  const localInputRef = useRef<HTMLInputElement>(null);
  const resolvedRef = inputRef ?? localInputRef;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    const validation = validateCourseUrl(url);
    if (!validation.isValid) {
      setError(validation.error);
      return;
    }

    setError(undefined);
    try {
      const added = await onAddCourse(url.trim());
      if (added !== false) {
        setUrl("");
      }
    } catch {
      // Preserve URL in the input on failure so the user can retry or edit
    }
  }

  function handleUrlChange(e: React.ChangeEvent<HTMLInputElement>) {
    setUrl(e.target.value);
    if (error) {
      setError(undefined);
    }
  }

  function handleClear() {
    setUrl("");
    if (error) {
      setError(undefined);
    }
    resolvedRef.current?.focus();
  }

  function handleSelectRecommendation(recUrl: string) {
    setUrl(recUrl);
    if (error) {
      setError(undefined);
    }
    resolvedRef.current?.focus();
  }

  return (
    <section className="w-full pt-8 pb-4">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-sm overflow-hidden transition-all">
          <div className="relative z-10 flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h1 className="text-xl sm:text-2xl font-heading font-bold text-text tracking-tight">
                  {t("dashboard.addCourseTitle")}
                </h1>
                <p className="text-xs sm:text-sm text-text-muted mt-1">
                  {t("dashboard.addCourseSubtitle")}
                </p>
              </div>
            </div>

            <form
              id="add-course-form"
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5"
            >
              <Input
                ref={resolvedRef}
                id="course-url-input"
                type="text"
                value={url}
                onChange={handleUrlChange}
                placeholder={t("dashboard.addCoursePlaceholder")}
                className="h-11"
                containerClassName="flex-1 min-w-0"
                autoComplete="off"
                disabled={isSubmitting}
                error={error}
                leftIcon={<YoutubeIcon className="w-5 h-5 text-red-500" />}
                rightAction={
                  url.length > 0 ? (
                    <button
                      type="button"
                      id="btn-clear-url"
                      disabled={isSubmitting}
                      onClick={handleClear}
                      className="p-1 text-text-dim hover:text-text rounded-md transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:pointer-events-none"
                      title={t("dashboard.clearInput")}
                      aria-label={t("dashboard.clearInput")}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : undefined
                }
              />

              <Button
                type="submit"
                id="btn-add-course"
                disabled={isSubmitting}
                isLoading={isSubmitting}
                className="h-9 sm:h-11 px-4 sm:px-5 self-start sm:self-auto text-xs sm:text-sm"
              >
                <span>{t("dashboard.addCourseButton")}</span>
              </Button>
            </form>

            <div className="flex flex-col gap-2 pt-1">
              <div className="text-[11px] font-medium text-text-dim uppercase tracking-wider">
                <span>{t("dashboard.quickRecommendations")}</span>
              </div>

              <div
                className="flex items-center gap-2 overflow-x-auto pb-2.5 pt-1 [scrollbar-width:thin]"
                id="recommendation-chips"
              >
                {RECOMMENDATIONS.map((chip) => (
                  <button
                    key={chip.url}
                    type="button"
                    onClick={() => handleSelectRecommendation(chip.url)}
                    disabled={isSubmitting}
                    className="recommendation-chip group inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-subtle hover:bg-surface-hover border border-border hover:border-brand/40 text-xs text-text transition-all cursor-pointer whitespace-nowrap min-w-0 max-w-full sm:max-w-none shrink-0 shadow-2xs disabled:opacity-50"
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${chip.dotClass} group-hover:scale-125 transition-transform`}
                    />
                    <span className="font-medium text-text min-w-0 truncate sm:overflow-visible sm:text-clip">
                      {chip.title}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-surface text-text-dim border border-border shrink-0">
                      {chip.channel}
                    </span>
                    <Plus className="w-3.5 h-3.5 text-text-dim group-hover:text-text transition-colors shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
