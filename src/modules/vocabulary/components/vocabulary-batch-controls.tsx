"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import type { VocabularyItem } from "../types/vocabulary";

export interface VocabularyBatchCreatorProps {
  onCreate: (title: string) => Promise<void> | void;
  onCancel: () => void;
  isCreating?: boolean;
  inputId?: string;
}

export function VocabularyBatchCreator({
  onCreate,
  onCancel,
  isCreating = false,
  inputId = "batch-title-input",
}: VocabularyBatchCreatorProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || isCreating) return;
    await onCreate(trimmed);
    setTitle("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-2.5 rounded-xl border border-brand/40 bg-surface shadow-xs flex items-center gap-2"
    >
      <input
        id={inputId}
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onCancel();
          }
        }}
        maxLength={120}
        autoFocus
        placeholder={t("vocabulary.batchTitlePlaceholder")}
        aria-label={t("vocabulary.batchTitlePlaceholder")}
        className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-border bg-bg text-text text-xs placeholder:text-text-dim focus:outline-none focus:border-brand"
      />
      <button
        type="submit"
        disabled={!title.trim() || isCreating}
        className="h-8 px-3 rounded-lg bg-brand hover:bg-brand/90 text-brand-fg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none shrink-0"
      >
        {t("vocabulary.batchCreateBtn")}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={isCreating}
        className="h-8 px-2.5 rounded-lg border border-border hover:bg-surface-hover text-text-muted text-xs font-medium transition-colors cursor-pointer shrink-0"
      >
        {t("vocabulary.batchCancelBtn")}
      </button>
    </form>
  );
}

export interface UnbatchedDropZoneProps {
  id: string;
  children: React.ReactNode;
}

export function UnbatchedDropZone({ id, children }: UnbatchedDropZoneProps) {
  const { t } = useTranslation();
  const { active, isOver, setNodeRef } = useDroppable({
    id,
    data: { kind: "unbatched" },
  });

  const draggedItem = active?.data.current?.item as VocabularyItem | undefined;
  const showUnlinkHint = Boolean(draggedItem?.batchId);

  return (
    <div
      ref={setNodeRef}
      data-droppable-id={id}
      className={cn(
        "space-y-3.5 rounded-xl transition-all",
        showUnlinkHint &&
          (isOver
            ? "p-2.5 border-2 border-dashed border-brand bg-brand/5"
            : "p-2.5 border border-dashed border-border/80 bg-surface-subtle/30")
      )}
    >
      {showUnlinkHint && (
        <div className="text-[11px] font-medium text-text-muted text-center py-1">
          {t("vocabulary.batchDropUnlinkHint")}
        </div>
      )}
      {children}
    </div>
  );
}
