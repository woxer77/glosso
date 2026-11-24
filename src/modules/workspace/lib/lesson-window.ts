export interface LessonWindowOptions {
  maxItems?: number;      // Default: 20
  prevTarget?: number;    // Default: 9
  nextTarget?: number;    // Default: 10
}

export interface LessonWindowResult<T> {
  windowedLessons: T[];
  startIndex: number;
  total: number;
}

/**
 * Returns a balanced window of lessons around the current lesson (up to maxItems, default 20):
 * - 9 preceding lessons (if available)
 * - 1 current lesson
 * - 10 following lessons (if available)
 * - If near start, expands forward to fill up to maxItems.
 * - If near end, expands backward to fill up to maxItems.
 * - If total <= maxItems, returns all lessons without trimming.
 */
export function computeLessonWindow<T extends { id: string }>(
  lessons: T[],
  currentLessonId: string,
  options?: LessonWindowOptions
): LessonWindowResult<T> {
  const total = lessons.length;
  const maxItems = options?.maxItems ?? 20;
  const prevTarget = options?.prevTarget ?? 9;

  if (total <= maxItems) {
    return {
      windowedLessons: [...lessons],
      startIndex: 0,
      total,
    };
  }

  const currentIndex = lessons.findIndex((l) => l.id === currentLessonId);
  const activeIndex = currentIndex === -1 ? 0 : currentIndex;

  let start = activeIndex - prevTarget;
  let end = start + maxItems;

  if (start < 0) {
    start = 0;
    end = Math.min(total, maxItems);
  } else if (end > total) {
    end = total;
    start = Math.max(0, total - maxItems);
  }

  return {
    windowedLessons: lessons.slice(start, end),
    startIndex: start,
    total,
  };
}
