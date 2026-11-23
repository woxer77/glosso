import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError } from "@/lib/errors";
import type {
  UserCourseCardData,
  DashboardSummary,
} from "../types/dashboard";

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

  const completedCountByCourse = new Map<string, number>();
  const progressByCourseLesson = new Map<string, number>();
  const latestProgressLessonIdByCourse = new Map<string, string>();

  for (const progress of progressRecords) {
    if (progress.isCompleted) {
      completedCountByCourse.set(
        progress.courseId,
        (completedCountByCourse.get(progress.courseId) || 0) + 1
      );
    }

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
    const completedCount = completedCountByCourse.get(userCourse.courseId) || 0;
    const progressPercent = totalLessons > 0
      ? Math.min(100, Math.round((completedCount / totalLessons) * 100))
      : 0;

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
