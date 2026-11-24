"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { VocabularyItem } from "../../types/vocabulary";

export interface DraggableCardProps {
  item: VocabularyItem;
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

export function DraggableCard({
  item,
  children,
  disabled = false,
  className,
}: DraggableCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
    data: { item },
    disabled,
  });

  const style: React.CSSProperties = {
    // Transform with translate3d for smooth hardware-accelerated movement
    transform: transform ? CSS.Translate.toString(transform) : undefined,
    touchAction: "none",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative transition-opacity duration-150",
        isDragging && "opacity-35 pointer-events-none scale-[0.98]",
        className
      )}
      {...attributes}
      {...listeners}
    >
      {children}
    </div>
  );
}
