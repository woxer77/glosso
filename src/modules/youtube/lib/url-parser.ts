export interface CourseSourceResult {
  type: "playlist" | "video";
  id: string;
}

const DIRECT_PLAYLIST_ID_REGEX = /^[a-zA-Z0-9_-]{12,}$/;
const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{6,}$/;
const VIDEO_PATH_REGEX = /^\/(?:embed|v|shorts|watch)\/([a-zA-Z0-9_-]{6,})/;

export function parseCourseSource(input: string): CourseSourceResult | null {
  if (!input || typeof input !== "string") {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  // Matches standalone playlist ID without URL scheme or query parameters
  if (!trimmed.includes("/") && !trimmed.includes("?") && DIRECT_PLAYLIST_ID_REGEX.test(trimmed)) {
    return { type: "playlist", id: trimmed };
  }

  try {
    const url = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );
    const hostname = url.hostname.toLowerCase();
    const isYouTubeDomain = hostname === "youtube.com" || hostname.endsWith(".youtube.com");
    const isShortDomain = hostname === "youtu.be" || hostname.endsWith(".youtu.be");

    if (!isYouTubeDomain && !isShortDomain) {
      return null;
    }

    const listParam = url.searchParams.get("list")?.trim();
    if (listParam && listParam.length > 0) {
      return { type: "playlist", id: listParam };
    }

    if (isYouTubeDomain) {
      const vParam = url.searchParams.get("v")?.trim();
      if (vParam && VIDEO_ID_REGEX.test(vParam)) {
        return { type: "video", id: vParam };
      }

      const pathMatch = url.pathname.match(VIDEO_PATH_REGEX);
      if (pathMatch?.[1]) {
        return { type: "video", id: pathMatch[1] };
      }
    }

    if (isShortDomain) {
      const segments = url.pathname.split("/").filter(Boolean);
      if (segments.length > 0 && VIDEO_ID_REGEX.test(segments[0])) {
        return { type: "video", id: segments[0] };
      }
    }
  } catch {
    const match = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    if (match?.[1]) {
      return { type: "playlist", id: match[1] };
    }
  }

  return null;
}

export function parsePlaylistUrl(input: string): string | null {
  const source = parseCourseSource(input);
  return source?.type === "playlist" ? source.id : null;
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
