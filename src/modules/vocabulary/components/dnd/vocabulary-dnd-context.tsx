"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Layers } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { tCurrent } from "@/modules/i18n";
import { getCefrBadgeClass } from "../../lib/cefr";
import {
  VOCABULARY_BATCH_MAX_ITEMS,
  type MasteryLevel,
  type VocabularyBatch,
  type VocabularyItem,
} from "../../types/vocabulary";

export interface VocabularyDndContextProps {
  children: React.ReactNode;
  onUpdateMastery: (id: string, mastery: MasteryLevel) => Promise<void> | void;
  onAssignItemToBatch?: (itemId: string, batchId: string | null) => Promise<void> | void;
  onUpdateBatchMastery?: (batchId: string, mastery: MasteryLevel) => Promise<void> | void;
  items?: VocabularyItem[];
  batches?: VocabularyBatch[];
  id?: string;
}

function resolveTargetMastery(over: DragEndEvent["over"]): MasteryLevel | null {
  if (!over) return null;
  if (over.data.current?.level) {
    return over.data.current.level as MasteryLevel;
  }
  const overId = String(over.id);
  if (overId.includes("weak")) return "weak";
  if (overId.includes("medium")) return "medium";
  if (overId.includes("strong")) return "strong";
  return null;
}

export function VocabularyDndContext({
  children,
  onUpdateMastery,
  onAssignItemToBatch,
  onUpdateBatchMastery,
  items = [],
  batches = [],
  id = "vocabulary-dnd-context",
}: VocabularyDndContextProps) {
  const [activeItem, setActiveItem] = useState<VocabularyItem | null>(null);
  const [activeBatch, setActiveBatch] = useState<VocabularyBatch | null>(null);

  // Require 8px cursor movement to differentiate between card clicks and drag gestures
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const activeData = event.active.data.current;
    const activeId = String(event.active.id);

    if (activeData?.kind === "batch" || activeId.startsWith("batch-drag:")) {
      const batchId = activeId.replace("batch-drag:", "");
      const batch =
        (activeData?.batch as VocabularyBatch | undefined) ??
        batches.find((b) => b.id === batchId) ??
        null;
      setActiveBatch(batch);
      setActiveItem(null);
      return;
    }

    const itemFromData = activeData?.item as VocabularyItem | undefined;
    const item = itemFromData || items.find((i) => i.id === activeId) || null;
    setActiveItem(item);
    setActiveBatch(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveItem(null);
    setActiveBatch(null);

    if (!over) return;

    const activeData = active.data.current;
    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeData?.kind === "batch" || activeId.startsWith("batch-drag:")) {
      const batchId = activeId.replace("batch-drag:", "");
      const currentBatch =
        (activeData?.batch as VocabularyBatch | undefined) ??
        batches.find((b) => b.id === batchId);
      const targetLevel = resolveTargetMastery(over);

      if (currentBatch && targetLevel && currentBatch.mastery !== targetLevel) {
        onUpdateBatchMastery?.(currentBatch.id, targetLevel);
      }
      return;
    }

    const activeItemFromData = activeData?.item as VocabularyItem | undefined;
    const currentItem = activeItemFromData || items.find((i) => i.id === activeId);
    if (!currentItem) return;

    if (over.data.current?.kind === "batch" || overId.startsWith("batch-drop:")) {
      const targetBatchId =
        (over.data.current?.batchId as string | undefined) ??
        overId.replace("batch-drop:", "");

      if (!targetBatchId || currentItem.batchId === targetBatchId) {
        return;
      }

      const targetBatch = batches.find((b) => b.id === targetBatchId);
      const targetBatchCount =
        items.length > 0
          ? items.filter((i) => i.batchId === targetBatchId).length
          : (targetBatch?.itemCount ?? 0);

      if (targetBatchCount >= VOCABULARY_BATCH_MAX_ITEMS) {
        toast.error(
          tCurrent("vocabulary.batchLimitReached", { max: VOCABULARY_BATCH_MAX_ITEMS })
        );
        return;
      }

      onAssignItemToBatch?.(currentItem.id, targetBatchId);
      return;
    }

    if (over.data.current?.kind === "unbatched" || overId.endsWith("-unbatched-drop")) {
      if (currentItem.batchId) {
        onAssignItemToBatch?.(currentItem.id, null);
      }
      return;
    }

    const targetLevel = resolveTargetMastery(over);
    if (!targetLevel) return;

    if (currentItem.mastery !== targetLevel) {
      // Single atomic mutation: server & optimistic cache clear batchId when mastery changes
      onUpdateMastery(currentItem.id, targetLevel);
      return;
    }

    if (currentItem.batchId) {
      onAssignItemToBatch?.(currentItem.id, null);
    }
  };

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      autoScroll={false}
    >
      {children}

      <DragOverlay zIndex={60} dropAnimation={null}>
        {activeItem ? (
          <div className="rounded-xl border-2 border-brand bg-surface shadow-2xl p-3 max-w-sm pointer-events-none opacity-75 z-50 rotate-1 select-none">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-heading font-bold text-sm text-text truncate">
                  {activeItem.text}
                </span>
                {activeItem.cefr && (
                  <span
                    className={cn(
                      "inline-flex items-center justify-center h-4 px-1 text-[9px] font-bold uppercase rounded border shrink-0",
                      getCefrBadgeClass(activeItem.cefr)
                    )}
                  >
                    {activeItem.cefr}
                  </span>
                )}
              </div>
              <span
                className={cn(
                  "text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0",
                  activeItem.mastery === "weak"
                    ? "bg-status-weak/15 text-status-weak"
                    : activeItem.mastery === "medium"
                    ? "bg-status-medium/15 text-status-medium"
                    : "bg-status-strong/15 text-status-strong"
                )}
              >
                {activeItem.mastery}
              </span>
            </div>
            {activeItem.translation && (
              <p className="text-xs text-text-muted mt-1 truncate">
                {activeItem.translation}
              </p>
            )}
          </div>
        ) : activeBatch ? (
          <div className="rounded-xl border-2 border-brand bg-surface shadow-2xl p-3 max-w-sm pointer-events-none opacity-75 z-50 rotate-1 select-none">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Layers className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
                <span className="font-heading font-bold text-sm text-text truncate">
                  {activeBatch.title}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-text-muted shrink-0">
                {items.filter((i) => i.batchId === activeBatch.id).length} /{" "}
                {VOCABULARY_BATCH_MAX_ITEMS}
              </span>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
