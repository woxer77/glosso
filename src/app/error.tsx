"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronDown, ChevronUp, Headphones, LayoutDashboard, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    // Log exception to client console
    console.error("Global application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text relative overflow-x-hidden selection:bg-brand selection:text-brand-fg">
      {/* Background Decorative Grid */}
      <div className="fixed inset-0 pointer-events-none -z-10 select-none overflow-hidden text-border" aria-hidden="true">
        <svg
          className="absolute inset-0 w-full h-full opacity-65 [mask-image:radial-gradient(ellipse_85%_80%_at_50%_50%,#000_55%,transparent_100%)]"
          width="100%"
          height="100%"
        >
          <defs>
            <pattern id="error-grid-pattern" width="56" height="56" patternUnits="userSpaceOnUse">
              <path d="M 56 0 L 0 0 0 56" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity="0.4" />
              <circle cx="0" cy="0" r="1.5" fill="currentColor" fill-opacity="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#error-grid-pattern)" />
        </svg>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/80 backdrop-blur-md transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 cursor-pointer group">
            <div className="w-9 h-9 rounded-lg bg-brand flex items-center justify-center text-brand-fg shadow-sm">
              <Headphones className="w-5 h-5" />
            </div>
            <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight text-text">
              GLOSSO
            </span>
          </Link>
        </div>
      </header>

      {/* Main Error Body */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
        <div className="relative w-full max-w-xl mx-auto flex flex-col items-center text-center">
          {/* Ambient Glow */}
          <div
            className="absolute -top-16 left-1/2 -translate-x-1/2 w-72 h-72 bg-status-weak/10 blur-3xl rounded-full pointer-events-none -z-10"
            aria-hidden="true"
          />

          {/* Icon Badge */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-surface/95 border border-border shadow-2xl flex items-center justify-center backdrop-blur-md mb-6">
            <AlertTriangle className="w-8 h-8 sm:w-10 sm:h-10 text-status-weak" />
          </div>

          {/* Status Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-status-weak/10 text-status-weak border border-status-weak/25 shadow-xs mb-3">
            <span>Unexpected Error Occurred</span>
          </div>

          {/* Heading & Subtitle */}
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-text tracking-tight">
            Something went wrong
          </h1>
          <p className="text-sm text-text-muted max-w-md mt-2.5 leading-relaxed">
            An unexpected error occurred while rendering this view. You can retry the operation or return to the safe dashboard.
          </p>

          {/* Action Buttons */}
          <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-brand-fg font-semibold text-sm shadow-md transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Try Again</span>
            </button>

            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text font-semibold text-sm transition-all cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4 text-text-dim" />
              <span>Return to Dashboard</span>
            </Link>
          </div>

          {/* Error Details Accordion */}
          <div className="w-full mt-8 rounded-2xl border border-border bg-surface/70 text-left p-4 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setShowDetails((prev) => !prev)}
              className="w-full flex items-center justify-between text-xs font-medium text-text-muted hover:text-text cursor-pointer"
            >
              <span>Error Details {error.digest && `(Digest: ${error.digest})`}</span>
              {showDetails ? (
                <ChevronUp className="w-4 h-4 text-text-dim" />
              ) : (
                <ChevronDown className="w-4 h-4 text-text-dim" />
              )}
            </button>

            {showDetails && (
              <div className="mt-3 pt-3 border-t border-border">
                <p className="text-xs font-mono text-status-weak font-semibold break-words">
                  {error.message || "Unknown error"}
                </p>
                {error.stack && (
                  <pre className="mt-2 text-[11px] font-mono text-text-dim max-h-48 overflow-y-auto whitespace-pre-wrap p-2 rounded-lg bg-bg border border-border">
                    {error.stack}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-border py-4 bg-surface/40 backdrop-blur-xs text-center text-xs text-text-dim">
        <span>GLOSSO Language Learning Studio • Resilient Error Boundary</span>
      </footer>
    </div>
  );
}
