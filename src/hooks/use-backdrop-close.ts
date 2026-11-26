"use client";

import { useMemo, useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";

export interface UseBackdropCloseOptions {
  disabled?: boolean;
}

export interface BackdropCloseHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onMouseDown: (event: MouseEvent<HTMLElement>) => void;
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

export interface BackdropEventLike {
  target: EventTarget | null;
  currentTarget: EventTarget | null;
}

export function createBackdropCloseHandlers(
  onClose: () => void,
  pointerDownTargetRef: { current: EventTarget | null },
  disabled = false
): BackdropCloseHandlers {
  const recordPressTarget = (event: BackdropEventLike) => {
    pointerDownTargetRef.current = event.target;
  };

  const handleClick = (event: BackdropEventLike) => {
    // Require both press start and release/click on the backdrop itself so dragging text selection outside does not close the modal.
    const startedOnBackdrop =
      pointerDownTargetRef.current !== null &&
      pointerDownTargetRef.current === event.currentTarget;
    pointerDownTargetRef.current = null;

    if (!disabled && startedOnBackdrop && event.target === event.currentTarget) {
      onClose();
    }
  };

  return {
    onPointerDown: recordPressTarget,
    onMouseDown: recordPressTarget,
    onClick: handleClick,
  };
}

export function useBackdropClose(
  onClose: () => void,
  options: UseBackdropCloseOptions = {}
): BackdropCloseHandlers {
  const { disabled = false } = options;
  const pointerDownTargetRef = useRef<EventTarget | null>(null);

  return useMemo(
    () => createBackdropCloseHandlers(onClose, pointerDownTargetRef, disabled),
    [onClose, disabled]
  );
}
