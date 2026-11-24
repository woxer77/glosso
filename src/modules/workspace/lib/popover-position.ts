import type { WordPopoverTargetRect } from "../types/popover";
import {
  ESTIMATED_HEIGHT_PX,
  POPOVER_WIDTH_PX,
  TARGET_GAP_PX,
  VIEWPORT_PADDING_PX,
} from "../constants/popover";

export function calculatePopoverPosition(
  target: WordPopoverTargetRect,
  popoverWidth = POPOVER_WIDTH_PX,
  popoverHeight = ESTIMATED_HEIGHT_PX
): { top: number; left: number } {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  // Align popover horizontally to the center of the target rect
  let left = target.left + target.width / 2 - popoverWidth / 2;
  left = Math.max(
    VIEWPORT_PADDING_PX,
    Math.min(left, viewportWidth - popoverWidth - VIEWPORT_PADDING_PX)
  );

  // Position above the anchor by default to avoid covering following words
  let top = target.top - popoverHeight - TARGET_GAP_PX;
  if (top < VIEWPORT_PADDING_PX) {
    // Flip below the anchor when close to top viewport edge
    top = target.bottom + TARGET_GAP_PX;
  }

  // Prevent popover from spilling past bottom edge of the screen
  if (top + popoverHeight > viewportHeight - VIEWPORT_PADDING_PX) {
    top = Math.max(
      VIEWPORT_PADDING_PX,
      viewportHeight - popoverHeight - VIEWPORT_PADDING_PX
    );
  }

  return { top, left };
}
