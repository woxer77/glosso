import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError } from "@/lib/errors";
import type {
  UserCourseCardData,
  DashboardSummary,
} from "../types/dashboard";

export interface CourseProgressEntry {
  lessonId: string;
  timecode: number;
  isCompleted: boolean;
}

export interface CourseLessonDuration {
  id: string;
  duration: number;
}

export function calculateCourseProgressPercent(
  totalLessons: number,
  lessons: readonly CourseLessonDuration[],
  progressEntries: readonly CourseProgressEntry[]
): number {
  if (totalLessons <= 0 || progressEntries.length === 0) {
    return 0;
  }

  const durationByLessonId = new Map<string, number>();
  for (const lesson of lessons) {
    durationByLessonId.set(lesson.id, lesson.duration);
  }

  let totalFraction = 0;
  const seenLessons = new Set<string>();

  for (const entry of progressEntries) {
    if (seenLessons.has(entry.lessonId)) continue;
    seenLessons.add(entry.lessonId);

    if (entry.isCompleted) {
      totalFraction += 1;
      continue;
    }

    if (entry.timecode > 0) {
      const duration = durationByLessonId.get(entry.lessonId) ?? 0;
      totalFraction += duration > 0 ? Math.min(1, entry.timecode / duration) : 0.01;
    }
  }

  if (totalFraction <= 0) {
    return 0;
  }

  const rounded = Math.round((totalFraction / totalLessons) * 100);
  // Guarantee at least 1% when non-zero watch progress exists in large playlists
  return Math.min(100, Math.max(1, rounded));
}

/**
 * Retrieves all courses user is enrolled in with aggregated progress and last watched lesson info.
 */
export async function getUserCourses(userId: string): Promise<UserCourseCardData[]> {
  if (!userId) {
    throw new ValidationError("User ID is required");
  }

  const userCourses = await prisma.userCourse.findMany({
    where: { userId },
    include: {
      course: {
        include: {
          lessons: {
            orderBy: { lessonNumber: "asc" },
          },
        },
      },
      lastWatchedLesson: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  if (userCourses.length === 0) {
    return [];
  }

  const courseIds = userCourses.map((uc) => uc.courseId);

  // Fetch all lesson progress records for these courses to avoid N+1 queries
  const progressRecords = await prisma.userLessonProgress.findMany({
    where: {
      userId,
      courseId: { in: courseIds },
    },
    orderBy: { updatedAt: "desc" },
  });

  const progressEntriesByCourse = new Map<string, CourseProgressEntry[]>();
  const progressByCourseLesson = new Map<string, number>();
  const latestProgressLessonIdByCourse = new Map<string, string>();

  for (const progress of progressRecords) {
    const entries = progressEntriesByCourse.get(progress.courseId) || [];
    entries.push({
      lessonId: progress.lessonId,
      timecode: progress.timecode,
      isCompleted: progress.isCompleted,
    });
    progressEntriesByCourse.set(progress.courseId, entries);

    const key = `${progress.courseId}:${progress.lessonId}`;
    if (!progressByCourseLesson.has(key)) {
      progressByCourseLesson.set(key, progress.timecode);
    }

    if (!latestProgressLessonIdByCourse.has(progress.courseId)) {
      latestProgressLessonIdByCourse.set(progress.courseId, progress.lessonId);
    }
  }

  return userCourses.map((userCourse) => {
    const course = userCourse.course;
    const totalLessons = course.totalLessons > 0 ? course.totalLessons : course.lessons.length;
    const courseEntries = progressEntriesByCourse.get(userCourse.courseId) || [];
    const progressPercent = calculateCourseProgressPercent(
      totalLessons,
      course.lessons,
      courseEntries
    );

    // Resolve the active lesson: explicitly saved pointer -> most recently watched -> first lesson
    let activeLesson = userCourse.lastWatchedLesson;
    if (!activeLesson) {
      const latestLessonId = latestProgressLessonIdByCourse.get(userCourse.courseId);
      if (latestLessonId) {
        activeLesson = course.lessons.find((l) => l.id === latestLessonId) || null;
      }
    }
    if (!activeLesson && course.lessons.length > 0) {
      activeLesson = course.lessons[0] || null;
    }

    let lastWatchedLesson: UserCourseCardData["lastWatchedLesson"] = null;
    let lastWatchedTimecode = 0;

    if (activeLesson) {
      lastWatchedLesson = {
        id: activeLesson.id,
        lessonNumber: activeLesson.lessonNumber,
        title: activeLesson.title,
        duration: activeLesson.duration,
      };

      const key = `${userCourse.courseId}:${activeLesson.id}`;
      lastWatchedTimecode = progressByCourseLesson.get(key) || 0;
    }

    return {
      id: userCourse.id,
      courseId: userCourse.courseId,
      youtubePlaylistId: course.youtubePlaylistId,
      title: course.title,
      description: course.description,
      thumbnailUrl: course.thumbnailUrl,
      author: course.author,
      totalLessons,
      lastWatchedLesson,
      lastWatchedTimecode,
      progressPercent,
    };
  });
}

/**
 * Unenrolls user from course without deleting the global course catalog item.
 */
export async function unenrollCourse(userId: string, courseId: string): Promise<void> {
  if (!userId) {
    throw new ValidationError("User ID is required");
  }
  if (!courseId) {
    throw new ValidationError("Course ID is required");
  }

  const userCourse = await prisma.userCourse.findFirst({
    where: {
      userId,
      OR: [{ courseId }, { id: courseId }],
    },
  });

  if (!userCourse) {
    throw new NotFoundError("Course subscription");
  }

  await prisma.userCourse.delete({
    where: { id: userCourse.id },
  });
}

/**
 * Calculates dashboard statistics (enrolled courses count and vocabulary words count).
 */
export async function getDashboardSummary(userId: string): Promise<DashboardSummary> {
  if (!userId) {
    throw new ValidationError("User ID is required");
  }

  const [totalCourses, totalSavedWords] = await Promise.all([
    prisma.userCourse.count({
      where: { userId },
    }),
    prisma.vocabularyItem.count({
      where: { userId },
    }),
  ]);

  return {
    totalCourses,
    totalSavedWords,
  };
}
