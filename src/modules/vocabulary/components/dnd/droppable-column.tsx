"use client";

import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import type { MasteryLevel } from "../../types/vocabulary";

export interface DroppableColumnProps {
  id: string;
  level: MasteryLevel;
  children: React.ReactNode;
  className?: string;
  activeClassName?: string;
  disabled?: boolean;
}

export function DroppableColumn({
  id,
  level,
  children,
  className,
  activeClassName,
  disabled = false,
}: DroppableColumnProps) {
  const { isOver, setNodeRef } = useDroppable({
    id,
    data: { level },
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      data-droppable-id={id}
      data-level={level}
      className={cn(
        "transition-all duration-150",
        className,
        isOver && (activeClassName || "ring-2 ring-brand ring-offset-1 ring-offset-bg scale-[1.02]")
      )}
    >
      {children}
    </div>
  );
}
