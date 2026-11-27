"use client";

import { Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/modules/i18n";

interface EmptyStateProps {
  onLoadRecommended?: () => void;
  onFocusInput?: () => void;
  isAddingRecommended?: boolean;
}

export function EmptyState({
  onLoadRecommended,
  onFocusInput,
  isAddingRecommended = false,
}: EmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div
      id="empty-state-section"
      className="w-full rounded-3xl border border-dashed border-border bg-surface p-8 sm:p-14 shadow-sm flex flex-col items-center justify-center text-center"
    >
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-surface-subtle border border-border text-text-dim flex items-center justify-center mb-6 shadow-inner">
        <Tv className="w-8 h-8 sm:w-10 sm:h-10 text-text-dim" />
      </div>

      <h3 className="text-xl sm:text-2xl font-heading font-bold text-text tracking-tight">
        {t("dashboard.emptyTitle")}
      </h3>

      <p className="text-xs sm:text-sm text-text-muted mt-3 max-w-lg leading-relaxed">
        {t("dashboard.emptyDescription")}
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8 w-full sm:w-auto">
        <Button
          type="button"
          id="btn-restore-samples"
          onClick={onLoadRecommended}
          disabled={isAddingRecommended}
          isLoading={isAddingRecommended}
          variant="primary"
          className="w-full sm:w-auto px-5"
        >
          <span>
            {isAddingRecommended
              ? t("dashboard.addingRecommended")
              : t("dashboard.loadRecommended")}
          </span>
        </Button>

        <Button
          type="button"
          id="btn-focus-url-input"
          onClick={onFocusInput}
          disabled={isAddingRecommended}
          variant="secondary"
          className="w-full sm:w-auto px-5"
        >
          <span>{t("dashboard.pasteUrl")}</span>
        </Button>
      </div>
    </div>
  );
}
