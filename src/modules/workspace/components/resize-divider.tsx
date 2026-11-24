"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { GripDotsVertical, GripDotsHorizontal } from "@/ui/icons";

interface ResizeDividerProps {
  id?: string;
  direction?: "vertical" | "horizontal";
  className?: string;
  title?: string;
  onResize: (delta: number) => void;
  onResizeStart?: () => void;
  onResizeEnd?: () => void;
}

export function ResizeDivider({
  id,
  direction = "vertical",
  className,
  title,
  onResize,
  onResizeStart,
  onResizeEnd,
}: ResizeDividerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragPosRef = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    dragPosRef.current = direction === "vertical" ? e.clientX : e.clientY;
    onResizeStart?.();

    document.body.style.userSelect = "none";
    document.body.style.cursor = direction === "vertical" ? "col-resize" : "row-resize";
  };

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const currentPos = direction === "vertical" ? e.clientX : e.clientY;
      const delta = currentPos - dragPosRef.current;
      if (delta !== 0) {
        dragPosRef.current = currentPos;
        onResize(delta);
      }
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      onResizeEnd?.();
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [isDragging, direction, onResize, onResizeEnd]);

  if (direction === "horizontal") {
    return (
      <div
        id={id}
        role="separator"
        aria-orientation="horizontal"
        onPointerDown={handlePointerDown}
        className={cn(
          "h-2 w-full bg-surface hover:bg-surface-hover border-y border-border cursor-row-resize flex items-center justify-center shrink-0 transition-colors z-20 group select-none",
          isDragging && "bg-surface-hover",
          className
        )}
        title={title}
      >
        <GripDotsHorizontal className="text-text-dim group-hover:text-text transition-colors pointer-events-none" />
      </div>
    );
  }

  return (
    <div
      id={id}
      role="separator"
      aria-orientation="vertical"
      onPointerDown={handlePointerDown}
      className={cn(
        "hidden xl:flex w-2 h-full bg-surface hover:bg-surface-hover border-border cursor-col-resize items-center justify-center shrink-0 transition-colors z-20 group select-none",
        isDragging && "bg-surface-hover",
        className
      )}
      title={title}
    >
      <GripDotsVertical className="text-text-dim group-hover:text-text transition-colors pointer-events-none" />
    </div>
  );
}
