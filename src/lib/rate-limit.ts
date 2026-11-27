interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_TRACKED_BUCKETS = 5000;
const buckets = new Map<string, RateLimitBucket>();

function pruneExpiredTimestamps(timestamps: number[], windowStart: number): number[] {
  return timestamps.filter((ts) => ts > windowStart);
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now: number = Date.now()
): RateLimitResult {
  const windowStart = now - windowMs;
  const existing = buckets.get(key);
  const recent = existing ? pruneExpiredTimestamps(existing.timestamps, windowStart) : [];

  if (recent.length >= maxRequests) {
    const oldestInWindow = recent[0] ?? now;
    const retryAfterMs = Math.max(1000, oldestInWindow + windowMs - now);
    buckets.set(key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  // Evict oldest bucket when in-memory map reaches capacity to prevent unbounded growth
  if (!existing && buckets.size >= MAX_TRACKED_BUCKETS) {
    const firstKey = buckets.keys().next().value;
    if (firstKey !== undefined) {
      buckets.delete(firstKey);
    }
  }

  recent.push(now);
  buckets.set(key, { timestamps: recent });

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}
