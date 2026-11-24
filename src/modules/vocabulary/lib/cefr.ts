/**
 * Common European Framework of Reference for Languages (CEFR) levels.
 */
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

/**
 * Maps CEFR difficulty level (A1-C2) to matching Tailwind badge style classes.
 */
export function getCefrBadgeClass(level: string): string {
  switch (level.toUpperCase()) {
    case "A1":
      return "bg-status-strong/15 text-status-strong border-status-strong/35";
    case "A2":
      return "bg-teal-500/15 text-teal-400 border-teal-500/35";
    case "B1":
      return "bg-sky-500/15 text-sky-400 border-sky-500/35";
    case "B2":
      return "bg-amber-500/18 text-amber-400 border-amber-500/40";
    case "C1":
      return "bg-purple-500/18 text-purple-400 border-purple-500/40";
    case "C2":
      return "bg-rose-500/18 text-rose-400 border-rose-500/40";
    default:
      return "bg-brand/15 text-brand border-brand/35";
  }
}
