"use client";

import { Tv } from "lucide-react";

interface EmptyStateProps {
  onLoadRecommended?: () => void;
  onFocusInput?: () => void;
}

export function EmptyState({ onLoadRecommended, onFocusInput }: EmptyStateProps) {
  return (
    <section id="empty-state-section" className="w-full py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="w-full rounded-3xl border border-dashed border-border bg-surface p-8 sm:p-14 shadow-sm flex flex-col items-center justify-center">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-surface-subtle border border-border text-text-dim flex items-center justify-center mb-6 shadow-inner">
            <Tv className="w-8 h-8 sm:w-10 sm:h-10 text-text-dim" />
          </div>

          <h3 className="text-xl sm:text-2xl font-heading font-bold text-text tracking-tight">
            No courses added yet
          </h3>

          <p className="text-xs sm:text-sm text-text-muted mt-3 max-w-lg leading-relaxed">
            Paste a YouTube playlist or video link in the bar above or pick one of our recommended topics to start learning immediately.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8 w-full sm:w-auto">
            <button
              type="button"
              id="btn-restore-samples"
              onClick={onLoadRecommended}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-brand-fg font-semibold text-xs sm:text-sm flex items-center justify-center shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <span>Load Recommended Courses</span>
            </button>

            <button
              type="button"
              id="btn-focus-url-input"
              onClick={onFocusInput}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-surface-subtle hover:bg-surface-hover border border-border text-text font-medium text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer"
            >
              <span>Paste URL</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
