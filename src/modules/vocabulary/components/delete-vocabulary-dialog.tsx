"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBackdropClose } from "@/hooks/use-backdrop-close";
import { useTranslation } from "@/modules/i18n";
import type { VocabularyItem } from "../types/vocabulary";

export interface DeleteVocabularyDialogProps {
  isOpen: boolean;
  item: VocabularyItem | null;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting?: boolean;
}

export function DeleteVocabularyDialog({
  isOpen,
  item,
  onClose,
  onConfirm,
  isDeleting = false,
}: DeleteVocabularyDialogProps) {
  const { t } = useTranslation();
  const backdropProps = useBackdropClose(onClose, { disabled: isDeleting });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isDeleting) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isDeleting, onClose]);

  if (!isOpen || !item) {
    return null;
  }

  const isWord = item.type === "word";

  const dialogContent = (
    <div
      id="delete-vocabulary-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-vocab-dialog-title"
      {...backdropProps}
    >
      <div
        id="delete-vocabulary-dialog-content"
        className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl scale-100 transition-transform duration-200"
      >
        <button
          type="button"
          id="btn-close-delete-vocab-modal"
          onClick={onClose}
          disabled={isDeleting}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-text-dim hover:text-text hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-50"
          aria-label={t("dashboard.closeDialog")}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-status-weak/15 border border-status-weak/30 text-status-weak flex items-center justify-center shadow-inner">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>

          <div className="flex flex-col gap-2">
            <h3
              id="delete-vocab-dialog-title"
              className="text-lg font-heading font-bold text-text tracking-tight"
            >
              {isWord ? t("vocabulary.deleteWordTitle") : t("vocabulary.deleteExpressionTitle")}
            </h3>

            <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
              {t("vocabulary.deleteConfirmBefore")}
              <span id="delete-vocab-dialog-text" className="font-semibold text-text break-words">
                &ldquo;{item.text}&rdquo;
              </span>
              {t("vocabulary.deleteConfirmAfter")}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 w-full mt-3 pt-3 border-t border-border">
            <Button
              type="button"
              id="btn-cancel-delete-vocabulary"
              onClick={onClose}
              disabled={isDeleting}
              variant="outline"
              autoFocus
            >
              {t("common.cancel")}
            </Button>

            <Button
              type="button"
              id="btn-confirm-delete-vocabulary"
              onClick={onConfirm}
              disabled={isDeleting}
              isLoading={isDeleting}
              variant="destructive"
            >
              {isWord ? t("vocabulary.deleteWordBtn") : t("vocabulary.deleteExpressionBtn")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return dialogContent;
  }

  if (!mounted) return null;

  return createPortal(dialogContent, document.body);
}
