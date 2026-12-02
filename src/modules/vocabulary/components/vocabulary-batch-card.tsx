"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { ChevronDown, GraduationCap, GripVertical, Layers, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import {
  QUIZ_MIN_ITEMS,
  VOCABULARY_BATCH_MAX_ITEMS,
  type VocabularyBatch,
  type VocabularyItem,
} from "../types/vocabulary";

export interface VocabularyBatchCardProps {
  batch: VocabularyBatch;
  items: VocabularyItem[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onDelete: (batchId: string) => void;
  onStartQuiz?: (batch: VocabularyBatch, items: VocabularyItem[]) => void;
  isDeleting?: boolean;
  renderItem: (item: VocabularyItem, index: number) => React.ReactNode;
}

export function VocabularyBatchCard({
  batch,
  items,
  isExpanded,
  onToggleExpand,
  onDelete,
  onStartQuiz,
  isDeleting = false,
  renderItem,
}: VocabularyBatchCardProps) {
  const { t } = useTranslation();
  const batchLabel = t("vocabulary.batchDefaultLabel");
  const isFull = items.length >= VOCABULARY_BATCH_MAX_ITEMS;
  const canStartQuiz = items.length >= QUIZ_MIN_ITEMS;
  const isPendingSync = batch.id.startsWith("temp-batch-");

  const {
    active,
    attributes: dragAttributes,
    listeners: dragListeners,
    setNodeRef: setDragNodeRef,
    setActivatorNodeRef,
    isDragging,
  } = useDraggable({
    id: `batch-drag:${batch.id}`,
    data: { kind: "batch", batch },
    disabled: isPendingSync,
  });

  const { isOver, setNodeRef: setDropNodeRef } = useDroppable({
    id: `batch-drop:${batch.id}`,
    data: { kind: "batch", batchId: batch.id, batch },
    disabled: isPendingSync || active?.data.current?.kind === "batch",
  });

  const isDraggingItem =
    active !== null &&
    active.data.current?.kind !== "batch" &&
    !String(active.id).startsWith("batch-drag:");

  const draggedItem = active?.data.current?.item as VocabularyItem | undefined;
  const isAlreadyInThisBatch = draggedItem?.batchId === batch.id;
  const showDropActive = isOver && isDraggingItem && !isAlreadyInThisBatch;

  return (
    <div
      ref={(node) => {
        setDragNodeRef(node);
        setDropNodeRef(node);
      }}
      data-batch-id={batch.id}
      data-batch-mastery={batch.mastery}
      aria-disabled={isPendingSync || undefined}
      className={cn(
        "vocabulary-batch-card rounded-xl border bg-surface/90 shadow-xs transition-all overflow-hidden",
        isPendingSync && "opacity-55 pointer-events-none select-none",
        isDragging && "opacity-35 pointer-events-none z-50",
        showDropActive
          ? isFull
            ? "border-status-weak ring-2 ring-status-weak/60 bg-status-weak/5"
            : "border-brand ring-2 ring-brand/60 bg-brand/5"
          : isPendingSync
            ? "border-border/90"
            : "border-border/90 hover:border-brand/40"
      )}
    >
      <div className="p-2.5 sm:p-3 flex items-center justify-between gap-2 bg-surface-subtle/50 touch-pan-y">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <div
            ref={setActivatorNodeRef}
            {...(isPendingSync ? { tabIndex: -1 } : dragAttributes)}
            {...(isPendingSync ? {} : dragListeners)}
            className={cn(
              "batch-drag-grip w-7 h-7 rounded-md flex items-center justify-center text-text-dim touch-none shrink-0",
              isPendingSync
                ? "cursor-not-allowed"
                : "hover:text-text hover:bg-surface-hover cursor-grab active:cursor-grabbing"
            )}
            title={t("vocabulary.batchDragHint")}
            aria-label={t("vocabulary.batchDragHint")}
          >
            <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
          </div>

          <button
            type="button"
            onClick={onToggleExpand}
            disabled={isPendingSync}
            aria-expanded={isExpanded}
            className="batch-toggle-btn flex-1 min-w-0 min-h-7 flex items-center gap-2 text-left rounded-md px-1.5 py-0.5 hover:bg-surface-hover/70 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Layers className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
            <span className="font-heading font-bold text-sm text-text truncate">
              {batchLabel}
            </span>
            <span
              className={cn(
                "batch-count-badge inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-semibold tabular-nums shrink-0 border",
                isFull
                  ? "bg-status-medium/15 text-status-medium border-status-medium/30"
                  : "bg-surface text-text-muted border-border/70"
              )}
            >
              {items.length} / {VOCABULARY_BATCH_MAX_ITEMS}
            </span>
            <ChevronDown
              className={cn(
                "w-4 h-4 text-text-muted ml-auto shrink-0 transition-transform duration-200",
                isExpanded && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {canStartQuiz && (
            <button
              type="button"
              disabled={isPendingSync}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onStartQuiz?.(batch, items);
              }}
              className="batch-quiz-btn w-7 h-7 rounded-md flex items-center justify-center text-brand hover:bg-brand/15 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              title={t("vocabulary.batchQuizStartTitle")}
              aria-label={t("vocabulary.batchQuizStartAria", { title: batchLabel })}
            >
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(batch.id);
            }}
            disabled={isDeleting || isPendingSync}
            className="batch-delete-btn w-7 h-7 rounded-md flex items-center justify-center text-text-dim hover:text-status-weak hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            title={t("vocabulary.batchDeleteAria", { title: batchLabel })}
            aria-label={t("vocabulary.batchDeleteAria", { title: batchLabel })}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-2.5 sm:p-3 border-t border-border/60 bg-bg/40 space-y-2.5">
          {items.length > 0 ? (
            items.map((item, idx) => renderItem(item, idx))
          ) : (
            <div className="py-4 px-3 rounded-lg border border-dashed border-border text-center text-xs text-text-dim">
              {t("vocabulary.batchEmptyDropHint", { max: VOCABULARY_BATCH_MAX_ITEMS })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
