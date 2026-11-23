"use client";

import { useEffect } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import type { UserCourseCardData } from "../types/dashboard";

interface DeleteDialogProps {
  isOpen: boolean;
  course: UserCourseCardData | null;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting?: boolean;
}

export function DeleteDialog({
  isOpen,
  course,
  onClose,
  onConfirm,
  isDeleting = false,
}: DeleteDialogProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && isOpen && !isDeleting) {
        onClose();
      }
    }

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDeleting, onClose]);

  if (!isOpen || !course) {
    return null;
  }

  return (
    <div
      id="delete-course-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) {
          onClose();
        }
      }}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl scale-100 transition-transform duration-200"
        id="delete-modal-content"
      >
        <button
          type="button"
          id="btn-close-delete-modal"
          onClick={onClose}
          disabled={isDeleting}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-text-dim hover:text-text hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-50"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-status-weak/15 border border-status-weak/30 text-status-weak flex items-center justify-center shadow-inner">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="flex flex-col gap-2">
            <h3
              id="delete-dialog-title"
              className="text-lg font-heading font-bold text-text tracking-tight"
            >
              Remove Course?
            </h3>

            <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
              Are you sure you want to remove{" "}
              <span id="delete-dialog-course-name" className="font-semibold text-text">
                &ldquo;{course.title}&rdquo;
              </span>
              ? All your saved sentences and lesson bookmarks for this course will be permanently detached.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 w-full mt-3 pt-3 border-t border-border">
            <button
              type="button"
              id="btn-cancel-delete"
              onClick={onClose}
              disabled={isDeleting}
              className="px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              id="btn-confirm-delete"
              onClick={onConfirm}
              disabled={isDeleting}
              className="px-4 py-2 rounded-xl bg-status-weak hover:bg-rose-600 text-white text-xs sm:text-sm font-semibold flex items-center justify-center shadow-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <span>Delete Course</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
