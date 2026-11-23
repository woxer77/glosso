"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { AuthCard } from "@/modules/auth";

export default function AuthPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Client-side hydration guard to synchronize theme icons without layout flicker
  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "light" ? "dark" : "light");
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 bg-background dark:bg-[#14120f] bg-[#f8fafc] text-foreground dark:text-[#fbfaf8] text-[#0f172a] relative overflow-x-hidden selection:bg-[#f59e0b] selection:text-[#1c1a17]">
      {/* Background coordinate grid with dots (56x56) */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 select-none overflow-hidden text-border dark:text-[#2e2823] text-[#e2e8f0]"
        aria-hidden="true"
      >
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

      {/* Theme toggle in top right corner */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50">
        <button
          type="button"
          onClick={toggleTheme}
          className="w-9 h-9 rounded-lg border border-border dark:border-[#2e2823] border-[#e2e8f0] bg-surface dark:bg-[#1c1a17] bg-white hover:bg-surface-hover dark:hover:bg-[#26221d] hover:bg-[#f1f5f9] text-text-muted dark:text-[#c2b9ac] text-[#64748b] hover:text-text dark:hover:text-[#fbfaf8] hover:text-[#0f172a] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
          title="Toggle Dark / Light Theme"
          aria-label="Toggle Theme"
        >
          {mounted && resolvedTheme === "light" ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4" />
          )}
        </button>
      </div>

      <AuthCard />
    </div>
  );
}
