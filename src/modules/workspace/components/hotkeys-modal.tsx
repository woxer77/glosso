"use client";

import { useEffect } from "react";
import { Keyboard, X } from "lucide-react";

export interface HotkeysModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutItem {
  keys: string[];
  action: string;
  description: string;
}

const SHORTCUTS: ShortcutItem[] = [
  {
    keys: ["Space"],
    action: "Play / Pause",
    description: "Toggle video playback in the studio player",
  },
  {
    keys: ["Enter"],
    action: "Submit Translation",
    description: "Submit typed sentence from typing bar to history",
  },
  {
    keys: ["Esc"],
    action: "Pause & Close",
    description: "Pause video playback or close open dialogs and popovers",
  },
  {
    keys: ["Ctrl", "T"],
    action: "Quick Translate",
    description: "Open instant translation modal (⌘+T on macOS)",
  },
  {
    keys: ["Alt", "T"],
    action: "Quick Translate (Alt)",
    description: "Secondary shortcut to invoke instant translation modal",
  },
  {
    keys: ["?"],
    action: "Hotkeys Reference",
    description: "Toggle this keyboard shortcuts cheatsheet",
  },
];

export function HotkeysModal({ isOpen, onClose }: HotkeysModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      id="hotkeys-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs select-none md:select-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hotkeys-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-3 bg-surface-subtle/30">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/15 border border-brand/25 text-brand flex items-center justify-center">
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="hotkeys-modal-title"
                className="font-heading font-extrabold text-base text-text tracking-tight"
              >
                Keyboard Shortcuts
              </h2>
              <p className="text-[11px] text-text-dim">
                Studio navigation and quick actions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-muted hover:text-text flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close shortcuts dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shortcuts List */}
        <div className="p-5 space-y-2.5 max-h-[60vh] overflow-y-auto">
          {SHORTCUTS.map((item) => (
            <div
              key={item.action}
              className="p-3 rounded-xl bg-surface-subtle/25 border border-border/70 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-text">{item.action}</p>
                <p className="text-[11px] text-text-dim mt-0.5">{item.description}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {item.keys.map((k, idx) => (
                  <span key={idx} className="flex items-center gap-1">
                    <kbd className="min-w-[28px] h-6 px-1.5 rounded-md bg-bg border border-border/80 font-mono text-[11px] font-bold text-text flex items-center justify-center shadow-2xs">
                      {k}
                    </kbd>
                    {idx < item.keys.length - 1 && (
                      <span className="text-[10px] text-text-dim font-bold">+</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border bg-surface-subtle/20 flex items-center justify-between text-xs text-text-dim">
          <span>Press <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-bg border border-border">?</kbd> anytime to view</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-text font-semibold text-xs transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
