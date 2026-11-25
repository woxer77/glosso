import { WORKSPACE_STORAGE_KEYS } from "@/modules/workspace/constants/layout";

export { WORKSPACE_STORAGE_KEYS };

export function clampDimension(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function readStoredDimension(
  key: string,
  fallback: number,
  min: number,
  max: number
): number {
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(key);
    // Empty strings coerce to 0 with Number(), so treat them as missing values
    if (raw === null || raw.trim() === "") {
      return fallback;
    }

    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      return fallback;
    }

    return clampDimension(parsed, min, max);
  } catch {
    return fallback;
  }
}

export function writeStoredDimension(key: string, value: number): void {
  if (typeof window === "undefined" || !Number.isFinite(value)) {
    return;
  }

  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage quota or security errors in restricted browser contexts
  }
}
