"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ChevronDown, Globe, LogOut, Moon, Settings, Sun } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface StudioProfileMenuProps {
  userEmail?: string;
  onOpenSettings?: () => void;
}

export function StudioProfileMenu({
  userEmail = "",
  onOpenSettings,
}: StudioProfileMenuProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "light" ? "dark" : "light");
  };

  const handleSignOut = async () => {
    try {
      await apiClient.post("/api/auth/sign-out");
    } finally {
      router.push("/auth");
    }
  };

  const initial = userEmail ? userEmail[0].toUpperCase() : "U";
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div className="relative" id="profile-container" ref={containerRef}>
      <button
        type="button"
        id="profile-menu-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-1.5 p-1 rounded-xl border border-border hover:border-brand/40 bg-surface hover:bg-surface-hover transition-all cursor-pointer focus:outline-none"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-brand/15 border border-brand/25 text-brand font-bold text-xs flex items-center justify-center shrink-0">
          {initial}
        </div>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 text-text-muted transition-transform mr-1",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div
          id="profile-dropdown"
          className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-surface shadow-2xl py-2 z-50 text-xs animate-in fade-in slide-in-from-top-2 duration-150 select-none overflow-hidden"
          role="menu"
          aria-orientation="vertical"
        >
          <div className="px-3.5 py-2.5 border-b border-border/80 mb-1 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand/15 border border-brand/25 text-brand font-bold text-xs flex items-center justify-center shrink-0">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-text truncate">
                {userEmail || "Signed in user"}
              </p>
            </div>
          </div>

          <div className="px-1.5 space-y-0.5">
            <button
              type="button"
              id="profile-settings-btn"
              onClick={() => {
                setIsOpen(false);
                onOpenSettings?.();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
            >
              <Settings className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
              <span className="font-medium">Settings</span>
            </button>

            <button
              type="button"
              id="profile-language-btn"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
              aria-label="Select Interface Language"
            >
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                <span className="font-medium">Interface Language</span>
              </div>
              <span className="text-[10px] font-mono text-text-dim uppercase">EN</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
              aria-label="Toggle Dark Theme"
            >
              <div className="flex items-center gap-2.5">
                {isDark ? (
                  <Moon className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                ) : (
                  <Sun className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                )}
                <span className="font-medium">Dark Theme</span>
              </div>
              <div
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out p-0.5",
                  isDark ? "bg-brand" : "bg-border"
                )}
                role="switch"
                aria-checked={isDark}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ease-in-out",
                    isDark ? "translate-x-4" : "translate-x-0"
                  )}
                />
              </div>
            </button>
          </div>

          <div className="border-t border-border/80 my-1.5 mx-2" />

          <div className="px-1.5 space-y-0.5">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-status-weak hover:bg-status-weak/10 transition-colors font-medium cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-status-weak" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
