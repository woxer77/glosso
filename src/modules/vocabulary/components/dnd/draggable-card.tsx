"use client";

import { useDraggable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import type { VocabularyItem } from "../../types/vocabulary";

export interface DragHandleAttributes {
  ref: (element: HTMLElement | null) => void;
  attributes: ReturnType<typeof useDraggable>["attributes"];
  listeners: ReturnType<typeof useDraggable>["listeners"];
}

export interface DraggableCardProps {
  item: VocabularyItem;
  children: React.ReactNode | ((dragHandleProps: DragHandleAttributes) => React.ReactNode);
  disabled?: boolean;
  className?: string;
}

export function DraggableCard({
  item,
  children,
  disabled = false,
  className,
}: DraggableCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: item.id,
    data: { item },
    disabled,
  });

  const dragHandleProps: DragHandleAttributes = {
    ref: setActivatorNodeRef,
    attributes,
    listeners,
  };

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "relative touch-pan-y transition-opacity duration-150",
        isDragging && "opacity-35 pointer-events-none z-50",
        className
      )}
    >
      {typeof children === "function" ? children(dragHandleProps) : children}
    </div>
  );
}
