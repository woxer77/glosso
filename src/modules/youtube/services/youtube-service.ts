import axios, { AxiosResponse } from "axios";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { getSettings } from "@/modules/settings/server";
import { NotFoundError, ValidationError, ExternalServiceError, AppError } from "@/lib/errors";
import { parseCourseSource, parseIsoDuration } from "../lib/url-parser";
import type { YouTubePlaylistData, PlaylistUpdateCheckResult } from "../types/youtube";
import type { Course, Lesson } from "@prisma/client";

interface PlaylistsApiResponse {
  etag?: string;
  items?: Array<{
    etag?: string;
    snippet?: {
      title?: string;
      description?: string;
      channelTitle?: string;
      thumbnails?: Record<string, { url?: string }>;
    };
    contentDetails?: {
      itemCount?: number;
    };
  }>;
}

interface PlaylistItemsApiResponse {
  nextPageToken?: string;
  items?: Array<{
    snippet?: {
      title?: string;
      position?: number;
      resourceId?: { videoId?: string };
      thumbnails?: Record<string, { url?: string }>;
    };
    contentDetails?: {
      videoId?: string;
    };
  }>;
}

interface VideosApiResponse {
  etag?: string;
  items?: Array<{
    id: string;
    etag?: string;
    snippet?: {
      title?: string;
      description?: string;
      channelTitle?: string;
      thumbnails?: Record<string, { url?: string }>;
    };
    contentDetails?: {
      duration?: string;
    };
  }>;
}

function getBestThumbnail(thumbnails?: Record<string, { url?: string }>): string {
  if (!thumbnails) return "";
  return (
    thumbnails.maxres?.url ||
    thumbnails.standard?.url ||
    thumbnails.high?.url ||
    thumbnails.medium?.url ||
    thumbnails.default?.url ||
    ""
  );
}

function handleAxiosError(serviceName: string, error: unknown): never {
  if (error instanceof AppError) {
    throw error;
  }
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    if (status === 404) {
      throw new NotFoundError("YouTube playlist");
    }
    const message = (error.response?.data as { error?: { message?: string } })?.error?.message || error.message;
    throw new ExternalServiceError(serviceName, message, {
      status,
      data: error.response?.data,
    });
  }
  throw error;
}

export async function checkPlaylistUpdate(
  playlistId: string,
  currentEtag?: string | null,
  currentTotal?: number,
  customApiKey?: string
): Promise<PlaylistUpdateCheckResult> {
  const apiKey = customApiKey || env.YOUTUBE_API_KEY;

  try {
    const response: AxiosResponse<PlaylistsApiResponse> = await axios.get(
      "https://www.googleapis.com/youtube/v3/playlists",
      {
        params: {
          part: "snippet,contentDetails",
          id: playlistId,
          key: apiKey,
        },
      }
    );

    const data = response.data;
    const item = data.items?.[0];
    if (!item) {
      throw new NotFoundError("YouTube playlist");
    }

    const newEtag = item.etag || data.etag;
    const newTotal = item.contentDetails?.itemCount ?? 0;

    const hasChanges =
      (currentEtag != null && newEtag !== currentEtag) ||
      (currentTotal != null && newTotal !== currentTotal);

    return {
      hasChanges,
      newEtag,
      newTotal,
    };
  } catch (error) {
    handleAxiosError("YouTube Data API", error);
  }
}

export async function fetchPlaylistDetails(
  playlistId: string,
  customApiKey?: string
): Promise<YouTubePlaylistData> {
  const apiKey = customApiKey || env.YOUTUBE_API_KEY;

  try {
    const metaResponse: AxiosResponse<PlaylistsApiResponse> = await axios.get(
      "https://www.googleapis.com/youtube/v3/playlists",
      {
        params: {
          part: "snippet,contentDetails",
          id: playlistId,
          key: apiKey,
        },
      }
    );

    const metaData = metaResponse.data;
    const metaItem = metaData.items?.[0];
    if (!metaItem) {
      throw new NotFoundError("YouTube playlist");
    }

    const title = metaItem.snippet?.title || "Untitled Playlist";
    const description = metaItem.snippet?.description || "";
    const author = metaItem.snippet?.channelTitle || "";
    const thumbnailUrl = getBestThumbnail(metaItem.snippet?.thumbnails);
    const etag = metaItem.etag || metaData.etag;
    const totalLessonsFromMeta = metaItem.contentDetails?.itemCount ?? 0;

    let pageToken: string | undefined = undefined;
    const rawItems: Array<{
      videoId: string;
      title: string;
      thumbnailUrl: string;
      position: number;
    }> = [];

    // Paginate through playlistItems in batches of 50
    do {
      const itemsResponse: AxiosResponse<PlaylistItemsApiResponse> = await axios.get(
        "https://www.googleapis.com/youtube/v3/playlistItems",
        {
          params: {
            part: "snippet,contentDetails",
            playlistId,
            maxResults: 50,
            pageToken: pageToken || undefined,
            key: apiKey,
          },
        }
      );

      const itemsData = itemsResponse.data;
      for (const item of itemsData.items || []) {
        const videoId = item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
        if (!videoId) continue;
        const itemTitle = item.snippet?.title || "Untitled Video";

        rawItems.push({
          videoId,
          title: itemTitle,
          thumbnailUrl: getBestThumbnail(item.snippet?.thumbnails),
          position: item.snippet?.position ?? rawItems.length,
        });
      }

      pageToken = itemsData.nextPageToken;
    } while (pageToken);

    // Batch query video durations in chunks of 50 IDs per YouTube API limits
    const durationMap = new Map<string, number>();
    const CHUNK_SIZE = 50;
    for (let i = 0; i < rawItems.length; i += CHUNK_SIZE) {
      const chunk = rawItems.slice(i, i + CHUNK_SIZE);
      const videoIds = chunk.map((item) => item.videoId).join(",");
      const videosResponse: AxiosResponse<VideosApiResponse> = await axios.get(
        "https://www.googleapis.com/youtube/v3/videos",
        {
          params: {
            part: "contentDetails",
            id: videoIds,
            key: apiKey,
          },
        }
      );

      const videosData = videosResponse.data;
      for (const video of videosData.items || []) {
        const durationSeconds = parseIsoDuration(video.contentDetails?.duration || "");
        durationMap.set(video.id, durationSeconds);
      }
    }

    const items = rawItems.map((item, index) => ({
      videoId: item.videoId,
      lessonNumber: index + 1,
      title: item.title,
      duration: durationMap.get(item.videoId) || 0,
      thumbnailUrl: item.thumbnailUrl,
    }));

    return {
      playlistId,
      title,
      description,
      thumbnailUrl,
      author,
      etag,
      totalLessons: items.length || totalLessonsFromMeta,
      items,
    };
  } catch (error) {
    handleAxiosError("YouTube Data API", error);
  }
}

export async function fetchVideoDetails(
  videoId: string,
  customApiKey?: string
): Promise<YouTubePlaylistData> {
  const apiKey = customApiKey || env.YOUTUBE_API_KEY;

  try {
    const response: AxiosResponse<VideosApiResponse> = await axios.get(
      "https://www.googleapis.com/youtube/v3/videos",
      {
        params: {
          part: "snippet,contentDetails",
          id: videoId,
          key: apiKey,
        },
      }
    );

    const videoItem = response.data.items?.[0];
    if (!videoItem) {
      throw new NotFoundError("YouTube video");
    }

    const title = videoItem.snippet?.title || "Untitled Video";
    const description = videoItem.snippet?.description || "";
    const author = videoItem.snippet?.channelTitle || "";
    const thumbnailUrl = getBestThumbnail(videoItem.snippet?.thumbnails);
    const duration = parseIsoDuration(videoItem.contentDetails?.duration || "");

    return {
      playlistId: `video:${videoId}`,
      title,
      description,
      thumbnailUrl,
      author,
      etag: videoItem.etag || response.data.etag,
      totalLessons: 1,
      items: [
        {
          videoId,
          lessonNumber: 1,
          title,
          duration,
          thumbnailUrl,
        },
      ],
    };
  } catch (error) {
    handleAxiosError("YouTube Data API", error);
  }
}

export async function getOrImportCourse(
  playlistUrlOrId: string,
  userId?: string,
  customApiKey?: string
): Promise<{ course: Course & { lessons: Lesson[] }; isCached: boolean; alreadyEnrolled: boolean }> {
  const source = parseCourseSource(playlistUrlOrId);
  if (!source) {
    throw new ValidationError("Invalid YouTube playlist or video URL");
  }

  const lookupPlaylistId =
    source.type === "playlist" ? source.id : `video:${source.id}`;

  // Check if course already exists in local database cache
  const existing = await prisma.course.findUnique({
    where: { youtubePlaylistId: lookupPlaylistId },
    include: {
      lessons: {
        orderBy: { lessonNumber: "asc" },
      },
    },
  });

  if (existing) {
    let alreadyEnrolled = false;
    if (userId) {
      const existingEnrollment = await prisma.userCourse.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId: existing.id,
          },
        },
        select: { id: true },
      });

      if (existingEnrollment) {
        alreadyEnrolled = true;
      } else {
        try {
          await prisma.userCourse.create({
            data: {
              userId,
              courseId: existing.id,
              lastWatchedLessonId: existing.lessons[0]?.id || null,
            },
          });
        } catch (error) {
          // Concurrent enrollment request created the record first
          if ((error as { code?: string })?.code === "P2002") {
            alreadyEnrolled = true;
          } else {
            throw error;
          }
        }
      }
    }

    return { course: existing, isCached: true, alreadyEnrolled };
  }

  let activeApiKey = customApiKey?.trim();
  if (!activeApiKey && userId) {
    try {
      const userSettings = await getSettings(userId);
      if (userSettings?.customYoutubeApiKey?.trim()) {
        activeApiKey = userSettings.customYoutubeApiKey.trim();
      }
    } catch {
      // Fallback to default
    }
  }

  // Fetch full details from YouTube API and persist atomically
  const playlistData =
    source.type === "playlist"
      ? await fetchPlaylistDetails(source.id, activeApiKey)
      : await fetchVideoDetails(source.id, activeApiKey);

  const course = await prisma.$transaction(async (tx) => {
    const created = await tx.course.create({
      data: {
        youtubePlaylistId: playlistData.playlistId,
        title: playlistData.title,
        description: playlistData.description,
        thumbnailUrl: playlistData.thumbnailUrl,
        author: playlistData.author,
        totalLessons: playlistData.totalLessons,
        etag: playlistData.etag,
        lastSyncedAt: new Date(),
      },
    });

    if (playlistData.items.length > 0) {
      await tx.lesson.createMany({
        data: playlistData.items.map((item) => ({
          courseId: created.id,
          youtubeVideoId: item.videoId,
          lessonNumber: item.lessonNumber,
          title: item.title,
          duration: item.duration,
          thumbnailUrl: item.thumbnailUrl,
          isUnavailable: item.title === "Private video" || item.title === "Deleted video",
        })),
      });
    }

    if (userId) {
      const firstLesson = await tx.lesson.findFirst({
        where: { courseId: created.id, lessonNumber: 1 },
      });
      await tx.userCourse.create({
        data: {
          userId,
          courseId: created.id,
          lastWatchedLessonId: firstLesson?.id || null,
        },
      });
    }

    return tx.course.findUniqueOrThrow({
      where: { id: created.id },
      include: {
        lessons: {
          orderBy: { lessonNumber: "asc" },
        },
      },
    });
  });

  return { course, isCached: false, alreadyEnrolled: false };
}

export async function syncCourse(
  courseId: string,
  customApiKey?: string,
  userId?: string
): Promise<Course & { lessons: Lesson[] }> {
  const existing = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      lessons: {
        orderBy: { lessonNumber: "asc" },
      },
    },
  });

  if (!existing) {
    throw new NotFoundError("Course");
  }

  if (existing.youtubePlaylistId.startsWith("video:")) {
    return prisma.course.update({
      where: { id: courseId },
      data: { lastSyncedAt: new Date() },
      include: {
        lessons: {
          orderBy: { lessonNumber: "asc" },
        },
      },
    });
  }

  let activeApiKey = customApiKey?.trim();
  if (!activeApiKey && userId) {
    try {
      const userSettings = await getSettings(userId);
      if (userSettings?.customYoutubeApiKey?.trim()) {
        activeApiKey = userSettings.customYoutubeApiKey.trim();
      }
    } catch {
      // Fallback to default
    }
  }

  const { hasChanges, newEtag } = await checkPlaylistUpdate(
    existing.youtubePlaylistId,
    existing.etag,
    existing.totalLessons,
    activeApiKey
  );

  if (!hasChanges) {
    return prisma.course.update({
      where: { id: courseId },
      data: { lastSyncedAt: new Date() },
      include: {
        lessons: {
          orderBy: { lessonNumber: "asc" },
        },
      },
    });
  }

  const playlistData = await fetchPlaylistDetails(existing.youtubePlaylistId, activeApiKey);

  return prisma.$transaction(async (tx) => {
    await tx.course.update({
      where: { id: courseId },
      data: {
        title: playlistData.title,
        description: playlistData.description,
        thumbnailUrl: playlistData.thumbnailUrl,
        author: playlistData.author,
        totalLessons: playlistData.totalLessons,
        etag: newEtag || playlistData.etag,
        lastSyncedAt: new Date(),
      },
    });

    for (const item of playlistData.items) {
      const existingLesson = existing.lessons.find(
        (lesson) => lesson.lessonNumber === item.lessonNumber
      );

      if (existingLesson) {
        await tx.lesson.update({
          where: { id: existingLesson.id },
          data: {
            youtubeVideoId: item.videoId,
            title: item.title,
            duration: item.duration,
            thumbnailUrl: item.thumbnailUrl,
            isUnavailable: item.title === "Private video" || item.title === "Deleted video",
          },
        });
      } else {
        await tx.lesson.create({
          data: {
            courseId,
            youtubeVideoId: item.videoId,
            lessonNumber: item.lessonNumber,
            title: item.title,
            duration: item.duration,
            thumbnailUrl: item.thumbnailUrl,
            isUnavailable: item.title === "Private video" || item.title === "Deleted video",
          },
        });
      }
    }

    return tx.course.findUniqueOrThrow({
      where: { id: courseId },
      include: {
        lessons: {
          orderBy: { lessonNumber: "asc" },
        },
      },
    });
  });
}
