export function parsePlaylistUrl(input: string): string | null {
  if (!input || typeof input !== "string") {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  // Matches standalone playlist ID without URL scheme or query parameters
  const directIdRegex = /^[a-zA-Z0-9_-]{12,}$/;
  if (!trimmed.includes("/") && !trimmed.includes("?") && directIdRegex.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(
      trimmed.startsWith("http://") || trimmed.startsWith("https://") ? trimmed : `https://${trimmed}`
    );
    const listParam = url.searchParams.get("list");
    if (listParam && listParam.trim().length > 0) {
      return listParam.trim();
    }
  } catch {
    const match = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    if (match?.[1]) {
      return match[1];
    }
  }

  return null;
}

export function parseIsoDuration(isoDuration: string): number {
  if (!isoDuration || typeof isoDuration !== "string") {
    return 0;
  }

  // Parse ISO 8601 duration string formatted as P(n)DT(n)H(n)M(n)S
  const matches = isoDuration.match(/P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/);
  if (!matches) {
    return 0;
  }

  const days = parseInt(matches[1] || "0", 10);
  const hours = parseInt(matches[2] || "0", 10);
  const minutes = parseInt(matches[3] || "0", 10);
  const seconds = parseInt(matches[4] || "0", 10);

  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}
