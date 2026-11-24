"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  ChevronRight,
  Compass,
  Headphones,
  LayoutDashboard,
  Moon,
  PlayCircle,
  Quote,
  Sun,
  VideoOff,
} from "lucide-react";
import { toast } from "sonner";

export default function NotFound() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(resolvedTheme === "light" ? "dark" : "light");
  };

  const handleSaveIdiom = () => {
    if (isSaved) return;
    setIsSaved(true);
    toast.success('Added "Barking up the wrong tree" to your Expressions!');
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text relative overflow-x-hidden selection:bg-brand selection:text-brand-fg">
      {/* 56x56 Grid Background */}
      <div className="fixed inset-0 pointer-events-none -z-10 select-none overflow-hidden text-border" aria-hidden="true">
        <svg
          className="absolute inset-0 w-full h-full opacity-90 dark:opacity-65 [mask-image:radial-gradient(ellipse_85%_80%_at_50%_50%,#000_55%,transparent_100%)]"
          width="100%"
          height="100%"
        >
          <defs>
            <pattern id="grid-dots-pattern" width="56" height="56" patternUnits="userSpaceOnUse">
              <path d="M 56 0 L 0 0 0 56" fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.55" />
              <circle cx="0" cy="0" r="2" fill="currentColor" fillOpacity="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid-dots-pattern)" />
        </svg>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/80 backdrop-blur-md transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/dashboard" className="flex items-center gap-2.5 cursor-pointer group" title="GLOSSO Dashboard">
            <div className="w-9 h-9 rounded-lg bg-brand flex items-center justify-center text-brand-fg shadow-sm group-hover:bg-brand-hover transition-colors">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight text-text">GLOSSO</span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase tracking-wider bg-surface-subtle border border-border text-text-dim">
                404
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              title="Toggle Dark / Light Theme"
              aria-label="Toggle Theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="relative w-full max-w-2xl mx-auto flex flex-col items-center text-center">
          {/* Ambient Glow */}
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 sm:w-96 h-80 sm:h-96 bg-brand/12 blur-3xl rounded-full pointer-events-none -z-10"
            aria-hidden="true"
          />

          {/* Status Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-brand/10 text-brand border border-brand/25 shadow-xs mb-4">
            <Compass className="w-3.5 h-3.5" />
            <span>Error 404 • Track Not Found</span>
          </div>

          {/* Giant Stylized 404 */}
          <div className="relative flex items-center justify-center my-1 select-none">
            <span className="text-8xl sm:text-9xl md:text-[10rem] font-black font-heading tracking-tighter leading-none bg-gradient-to-b from-brand via-brand/70 to-brand/15 bg-clip-text text-transparent">
              404
            </span>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-surface/95 border border-border shadow-2xl flex items-center justify-center backdrop-blur-md">
                <VideoOff className="w-8 h-8 sm:w-10 sm:h-10 text-text-dim" />
              </div>
            </div>
          </div>

          {/* Title & Copy */}
          <h1 className="text-2xl sm:text-4xl font-extrabold font-heading text-text tracking-tight mt-3">
            Lost in Translation?
          </h1>
          <p className="text-sm sm:text-base text-text-muted max-w-lg mt-3 leading-relaxed">
            The lesson or page you are looking for does not exist, has been relocated, or is speaking an entirely different dialect.
          </p>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-brand-fg font-semibold text-sm shadow-md transition-all cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Return to Dashboard</span>
            </Link>

            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text font-semibold text-sm transition-all cursor-pointer"
            >
              <PlayCircle className="w-4 h-4 text-text-dim" />
              <span>Open Workspace</span>
            </Link>

            <button
              type="button"
              id="btn-go-back"
              onClick={() => router.back()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-surface/60 hover:bg-surface text-text-muted hover:text-text font-medium text-sm transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go Back</span>
            </button>
          </div>

          {/* Educational Idiom Card */}
          <div className="w-full mt-10 p-5 sm:p-6 rounded-2xl bg-surface/80 border border-border text-left shadow-sm backdrop-blur-xs relative overflow-hidden transition-all hover:border-border/90">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-surface-subtle text-text-dim flex items-center justify-center">
                  <Quote className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs font-semibold text-text-dim uppercase tracking-wider">
                  Idiom of the 404
                </span>
              </div>
              <span className="inline-flex items-center self-start sm:self-auto text-[11px] font-mono font-medium text-text-dim px-2 py-0.5 rounded bg-surface-subtle border border-border">
                Level C1 • Figurative Idiom
              </span>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-base sm:text-lg font-bold text-text font-heading">
                  &ldquo;Barking up the wrong tree&rdquo;
                </span>
                <span className="text-xs font-mono text-brand font-medium">
                  /ˈbɑː.kɪŋ ʌp ðə rɒŋ triː/
                </span>
              </div>
              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                To pursue a mistaken line of thought or direct your energy and attention toward the completely wrong target.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs italic text-text-dim">
                  &ldquo;Looking for missing subtitles on GLOSSO? You might be barking up the wrong tree.&rdquo;
                </span>
                <button
                  type="button"
                  id="btn-add-idiom"
                  onClick={handleSaveIdiom}
                  className="self-start sm:self-auto text-xs font-semibold px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text hover:text-brand flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  {isSaved ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5 text-status-strong" />
                      <span className="text-status-strong">Saved to Expressions</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Save to Expressions</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Quick Nav Grid */}
          <div className="w-full mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <Link
              href="/dashboard"
              className="p-3.5 rounded-xl border border-border bg-surface/60 hover:bg-surface hover:border-brand/40 transition-all group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-text-dim uppercase">Hub</span>
                <ChevronRight className="w-3.5 h-3.5 text-text-dim group-hover:text-text group-hover:translate-x-0.5 transition-all" />
              </div>
              <div className="mt-2">
                <h2 className="text-xs font-semibold text-text group-hover:text-brand transition-colors">
                  Course Dashboard
                </h2>
                <p className="text-[11px] text-text-muted mt-0.5">Access your active playlists</p>
              </div>
            </Link>

            <Link
              href="/dashboard"
              className="p-3.5 rounded-xl border border-border bg-surface/60 hover:bg-surface hover:border-brand/40 transition-all group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-text-dim uppercase">Studio</span>
                <ChevronRight className="w-3.5 h-3.5 text-text-dim group-hover:text-text group-hover:translate-x-0.5 transition-all" />
              </div>
              <div className="mt-2">
                <h2 className="text-xs font-semibold text-text group-hover:text-brand transition-colors">
                  Studio Player
                </h2>
                <p className="text-[11px] text-text-muted mt-0.5">Resume typing and listening</p>
              </div>
            </Link>

            <Link
              href="/auth"
              className="p-3.5 rounded-xl border border-border bg-surface/60 hover:bg-surface hover:border-brand/40 transition-all group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-text-dim uppercase">Security</span>
                <ChevronRight className="w-3.5 h-3.5 text-text-dim group-hover:text-text group-hover:translate-x-0.5 transition-all" />
              </div>
              <div className="mt-2">
                <h2 className="text-xs font-semibold text-text group-hover:text-brand transition-colors">
                  Authentication
                </h2>
                <p className="text-[11px] text-text-muted mt-0.5">Sign in or switch account</p>
              </div>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-border py-4 sm:py-6 bg-surface/40 backdrop-blur-xs transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-dim">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand" />
            <span>GLOSSO Language Learning Studio</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="hover:text-text transition-colors">
              Dashboard
            </Link>
            <span className="text-border">•</span>
            <Link href="/dashboard" className="hover:text-text transition-colors">
              Workspace
            </Link>
            <span className="text-border">•</span>
            <Link href="/auth" className="hover:text-text transition-colors">
              Authentication
            </Link>
          </div>
          <p>© 2026 GLOSSO. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
