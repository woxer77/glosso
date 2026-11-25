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
import { cn } from "@/lib/utils";
import { getCefrBadgeClass } from "../../lib/cefr";
import type { MasteryLevel, VocabularyItem } from "../../types/vocabulary";

export interface VocabularyDndContextProps {
  children: React.ReactNode;
  onUpdateMastery: (id: string, mastery: MasteryLevel) => Promise<void> | void;
  items?: VocabularyItem[];
  id?: string;
}

export function VocabularyDndContext({
  children,
  onUpdateMastery,
  items = [],
  id = "vocabulary-dnd-context",
}: VocabularyDndContextProps) {
  const [activeItem, setActiveItem] = useState<VocabularyItem | null>(null);

  // Require 8px cursor movement to differentiate between card clicks and drag gestures
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const itemFromData = event.active.data.current?.item as VocabularyItem | undefined;
    const item = itemFromData || items.find((i) => i.id === event.active.id) || null;
    setActiveItem(item);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveItem(null);

    if (!over) return;

    const overId = String(over.id);
    let targetLevel: MasteryLevel | null = null;

    if (over.data.current?.level) {
      targetLevel = over.data.current.level as MasteryLevel;
    } else if (overId.includes("weak")) {
      targetLevel = "weak";
    } else if (overId.includes("medium")) {
      targetLevel = "medium";
    } else if (overId.includes("strong")) {
      targetLevel = "strong";
    }

    if (!targetLevel) return;

    const activeItemFromData = active.data.current?.item as VocabularyItem | undefined;
    const currentItem = activeItemFromData || items.find((i) => i.id === active.id);

    if (currentItem && currentItem.mastery !== targetLevel) {
      onUpdateMastery(currentItem.id, targetLevel);
    }
  };

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      autoScroll={{ threshold: { x: 0.1, y: 0.15 }, acceleration: 10 }}
    >
      {children}

      <DragOverlay zIndex={60} dropAnimation={{ duration: 180, easing: "cubic-bezier(0.18, 0.67, 0.6, 1.22)" }}>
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
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
