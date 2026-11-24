export interface CourseUrlValidationResult {
  isValid: boolean;
  error?: string;
  isPlaylist: boolean;
  isVideo: boolean;
  id?: string;
}

const ID_REGEX = /^[a-zA-Z0-9_-]{2,}$/;
const VIDEO_PATH_REGEX = /^\/(?:embed|v|shorts|watch)\/([a-zA-Z0-9_-]{6,})/;

/**
 * Validates YouTube URL for playlists or videos.
 * @param rawUrl User-entered string
 * @returns Validation result with an English error message when invalid
 */
export function validateCourseUrl(rawUrl: string): CourseUrlValidationResult {
  if (!rawUrl || typeof rawUrl !== "string") {
    return {
      isValid: false,
      error: "Please enter a YouTube playlist or video URL",
      isPlaylist: false,
      isVideo: false,
    };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      isValid: false,
      error: "Please enter a YouTube playlist or video URL",
      isPlaylist: false,
      isVideo: false,
    };
  }

  const invalidResult: CourseUrlValidationResult = {
    isValid: false,
    error: "Invalid YouTube URL. Please provide a link to a YouTube playlist or video.",
    isPlaylist: false,
    isVideo: false,
  };

  try {
    const urlString = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(urlString);

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return invalidResult;
    }

    const hostname = parsed.hostname.toLowerCase();
    const isYouTubeDomain = hostname === "youtube.com" || hostname.endsWith(".youtube.com");
    const isShortDomain = hostname === "youtu.be" || hostname.endsWith(".youtu.be");

    if (!isYouTubeDomain && !isShortDomain) {
      return invalidResult;
    }

    // 1. YouTube playlist parameter (list=...)
    const listParam = parsed.searchParams.get("list")?.trim();
    if (listParam && ID_REGEX.test(listParam)) {
      return {
        isValid: true,
        isPlaylist: true,
        isVideo: false,
        id: listParam,
      };
    }

    // 2. YouTube video on youtube.com or youtu.be
    if (isYouTubeDomain) {
      const vParam = parsed.searchParams.get("v")?.trim();
      if (vParam && ID_REGEX.test(vParam)) {
        return {
          isValid: true,
          isPlaylist: false,
          isVideo: true,
          id: vParam,
        };
      }

      const pathMatch = parsed.pathname.match(VIDEO_PATH_REGEX);
      if (pathMatch?.[1]) {
        return {
          isValid: true,
          isPlaylist: false,
          isVideo: true,
          id: pathMatch[1],
        };
      }
    }

    if (isShortDomain) {
      const segments = parsed.pathname.split("/").filter(Boolean);
      if (segments.length > 0 && ID_REGEX.test(segments[0])) {
        return {
          isValid: true,
          isPlaylist: false,
          isVideo: true,
          id: segments[0],
        };
      }
    }

    return invalidResult;
  } catch {
    return invalidResult;
  }
}
