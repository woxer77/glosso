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
  const dividerRef = useRef<HTMLDivElement>(null);
  const dragPosRef = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // In case environment does not support pointer capture
    }
    setIsDragging(true);
    dragPosRef.current = direction === "vertical" ? e.clientX : e.clientY;
    onResizeStart?.();

    document.body.classList.add("is-resizing");
    document.body.style.userSelect = "none";
    document.body.style.cursor = direction === "vertical" ? "col-resize" : "row-resize";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const currentPos = direction === "vertical" ? e.clientX : e.clientY;
    const delta = currentPos - dragPosRef.current;
    if (delta !== 0) {
      dragPosRef.current = currentPos;
      onResize(delta);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    setIsDragging(false);
    onResizeEnd?.();
    document.body.classList.remove("is-resizing");
    document.body.style.userSelect = "";
    document.body.style.cursor = "";
  };

  const handleLostPointerCapture = () => {
    if (isDragging) {
      setIsDragging(false);
      onResizeEnd?.();
      document.body.classList.remove("is-resizing");
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    }
  };

  useEffect(() => {
    if (!isDragging) return;

    document.body.classList.add("is-resizing");

    const onWindowMove = (e: PointerEvent) => {
      const currentPos = direction === "vertical" ? e.clientX : e.clientY;
      const delta = currentPos - dragPosRef.current;
      if (delta !== 0) {
        dragPosRef.current = currentPos;
        onResize(delta);
      }
    };

    const onWindowUp = () => {
      setIsDragging(false);
      onResizeEnd?.();
      document.body.classList.remove("is-resizing");
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };

    window.addEventListener("pointermove", onWindowMove);
    window.addEventListener("pointerup", onWindowUp);
    window.addEventListener("pointercancel", onWindowUp);

    return () => {
      window.removeEventListener("pointermove", onWindowMove);
      window.removeEventListener("pointerup", onWindowUp);
      window.removeEventListener("pointercancel", onWindowUp);
      document.body.classList.remove("is-resizing");
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [isDragging, direction, onResize, onResizeEnd]);

  if (direction === "horizontal") {
    return (
      <div
        ref={dividerRef}
        id={id}
        role="separator"
        aria-orientation="horizontal"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handleLostPointerCapture}
        className={cn(
          "h-2 w-full bg-surface hover:bg-surface-hover border-y border-border cursor-row-resize flex items-center justify-center shrink-0 transition-colors z-20 group select-none touch-none",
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
      ref={dividerRef}
      id={id}
      role="separator"
      aria-orientation="vertical"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={handleLostPointerCapture}
      className={cn(
        "hidden xl:flex w-2 h-full bg-surface hover:bg-surface-hover border-border cursor-col-resize items-center justify-center shrink-0 transition-colors z-20 group select-none touch-none",
        isDragging && "bg-surface-hover",
        className
      )}
      title={title}
    >
      <GripDotsVertical className="text-text-dim group-hover:text-text transition-colors pointer-events-none" />
    </div>
  );
}
