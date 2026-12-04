"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Globe,
  Languages,
  LogOut,
  Moon,
  Settings,
  StickyNote,
  Sun,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { InterfaceLanguageMenu, useTranslation } from "@/modules/i18n";

interface StudioProfileMenuProps {
  userEmail?: string;
  onOpenSettings?: () => void;
  onOpenTranslate?: () => void;
  onOpenNotes?: () => void;
  onOpenHistory?: () => void;
}

export function StudioProfileMenu({
  userEmail = "",
  onOpenSettings,
  onOpenTranslate,
  onOpenNotes,
  onOpenHistory,
}: StudioProfileMenuProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { lang, setLang, t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [menuView, setMenuView] = useState<"main" | "languages">("main");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setMenuView("main");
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
        onClick={() =>
          setIsOpen((prev) => {
            const next = !prev;
            if (!next) setMenuView("main");
            return next;
          })
        }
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
          {menuView === "languages" ? (
            <InterfaceLanguageMenu
              activeLang={lang}
              onSelect={(code) => {
                setLang(code);
                setMenuView("main");
              }}
              onBack={() => setMenuView("main")}
            />
          ) : (
            <div id="profile-main-view" className="transition-opacity duration-150">
              <div className="px-3.5 py-2.5 border-b border-border/80 mb-1 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand/15 border border-brand/25 text-brand font-bold text-xs flex items-center justify-center shrink-0">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-text truncate">
                    {userEmail || t("profile.signedInUser")}
                  </p>
                </div>
              </div>

              <div className="px-1.5 space-y-0.5">
                <button
                  type="button"
                  id="profile-translate-btn"
                  onClick={() => {
                    setIsOpen(false);
                    setMenuView("main");
                    onOpenTranslate?.();
                  }}
                  className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
                >
                  <Languages className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                  <span className="font-medium">{t("profile.quickTranslate")}</span>
                </button>

                <button
                  type="button"
                  id="profile-notes-btn"
                  onClick={() => {
                    setIsOpen(false);
                    setMenuView("main");
                    onOpenNotes?.();
                  }}
                  className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
                >
                  <StickyNote className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                  <span className="font-medium">{t("profile.notes")}</span>
                </button>

                <button
                  type="button"
                  id="profile-history-btn"
                  onClick={() => {
                    setIsOpen(false);
                    setMenuView("main");
                    onOpenHistory?.();
                  }}
                  className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
                >
                  <Clock className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                  <span className="font-medium">{t("drawers.recentlyWatched")}</span>
                </button>

                <button
                  type="button"
                  id="profile-settings-btn"
                  onClick={() => {
                    setIsOpen(false);
                    setMenuView("main");
                    onOpenSettings?.();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
                >
                  <Settings className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                  <span className="font-medium">{t("profile.settings")}</span>
                </button>

                <button
                  type="button"
                  id="profile-language-btn"
                  onClick={() => setMenuView("languages")}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
                  aria-label={t("profile.interfaceLanguage")}
                >
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                    <span className="font-medium">{t("profile.interfaceLanguage")}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      id="current-interface-lang-badge"
                      className="text-[10px] font-mono text-text-dim uppercase"
                    >
                      {lang.toUpperCase()}
                    </span>
                    <ChevronRight
                      id="profile-lang-chevron"
                      className="w-3.5 h-3.5 text-text-dim group-hover:text-text transition-transform"
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-text-muted hover:text-text hover:bg-surface-hover transition-colors text-left cursor-pointer group"
                  aria-label={t("profile.darkTheme")}
                >
                  <div className="flex items-center gap-2.5">
                    {isDark ? (
                      <Moon className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                    ) : (
                      <Sun className="w-4 h-4 text-text-dim group-hover:text-text transition-colors" />
                    )}
                    <span className="font-medium">{t("profile.darkTheme")}</span>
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
                  <span>{t("profile.signOut")}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
