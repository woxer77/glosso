import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError, ForbiddenError } from "@/lib/errors";
import type { Sentence } from "@prisma/client";
import type {
  WorkspaceLessonData,
  UserLessonProgressWithDetails,
} from "../types/workspace";

/**
 * Loads lesson metadata, full playlist of course lessons for switcher,
 * user's saved sentences, and the last saved timecode.
 * Also updates lastWatchedLessonId in UserCourse if the user is enrolled.
 */
export async function getWorkspaceLesson(
  userId: string,
  courseId: string,
  lessonId: string
): Promise<WorkspaceLessonData> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!lessonId || typeof lessonId !== "string") {
    throw new ValidationError("Lesson ID is required");
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      course: true,
    },
  });

  if (!lesson) {
    throw new NotFoundError("Lesson");
  }

  if (courseId && courseId.trim() !== "" && lesson.courseId !== courseId) {
    throw new NotFoundError("Lesson in course");
  }

  const resolvedCourseId = lesson.courseId;

  const [rawLessons, sentences, courseProgress] = await Promise.all([
    prisma.lesson.findMany({
      where: { courseId: resolvedCourseId },
      select: {
        id: true,
        lessonNumber: true,
        title: true,
        duration: true,
        thumbnailUrl: true,
        isUnavailable: true,
      },
      orderBy: { lessonNumber: "asc" },
    }),
    prisma.sentence.findMany({
      where: {
        userId,
        lessonId: lesson.id,
      },
      orderBy: [
        { timecode: "asc" },
        { createdAt: "asc" },
      ],
    }),
    prisma.userLessonProgress.findMany({
      where: {
        userId,
        courseId: resolvedCourseId,
      },
      select: {
        lessonId: true,
        timecode: true,
        isCompleted: true,
      },
    }),
  ]);

  // Update lastWatchedLessonId in UserCourse if enrollment exists
  await prisma.userCourse.updateMany({
    where: {
      userId,
      courseId: resolvedCourseId,
    },
    data: {
      lastWatchedLessonId: lesson.id,
    },
  });

  const progressByLessonId = new Map(
    courseProgress.map((item) => [item.lessonId, item])
  );
  const allLessons = rawLessons.map((item) => {
    const lessonProgress = progressByLessonId.get(item.id);
    return {
      ...item,
      isCompleted: lessonProgress?.isCompleted ?? false,
      timecode: lessonProgress?.timecode ?? 0,
    };
  });
  const lastTimecode = progressByLessonId.get(lesson.id)?.timecode ?? 0;

  return {
    course: lesson.course,
    lesson: {
      id: lesson.id,
      courseId: lesson.courseId,
      youtubeVideoId: lesson.youtubeVideoId,
      lessonNumber: lesson.lessonNumber,
      title: lesson.title,
      duration: lesson.duration,
      thumbnailUrl: lesson.thumbnailUrl,
      isUnavailable: lesson.isUnavailable,
      createdAt: lesson.createdAt,
      updatedAt: lesson.updatedAt,
    },
    allLessons,
    sentences,
    lastTimecode,
  };
}

/**
 * Saves a new sentence with timecode for a lesson.
 */
export async function saveSentence(
  userId: string,
  lessonId: string,
  text: string,
  timecode: number
): Promise<Sentence> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!lessonId || typeof lessonId !== "string") {
    throw new ValidationError("Lesson ID is required");
  }
  if (typeof text !== "string" || !text.trim()) {
    throw new ValidationError("Sentence text is required and cannot be empty");
  }
  if (typeof timecode !== "number" || Number.isNaN(timecode) || timecode < 0) {
    throw new ValidationError("Timecode must be a non-negative number");
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
  });

  if (!lesson) {
    throw new NotFoundError("Lesson");
  }

  return prisma.sentence.create({
    data: {
      userId,
      lessonId,
      text: text.trim(),
      timecode: Math.floor(timecode),
    },
  });
}

/**
 * Deletes a sentence if it belongs to the user.
 */
export async function deleteSentence(
  userId: string,
  sentenceId: string
): Promise<void> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!sentenceId || typeof sentenceId !== "string") {
    throw new ValidationError("Sentence ID is required");
  }

  const sentence = await prisma.sentence.findUnique({
    where: { id: sentenceId },
  });

  if (!sentence) {
    throw new NotFoundError("Sentence");
  }

  if (sentence.userId !== userId) {
    throw new ForbiddenError("You are not allowed to delete this sentence");
  }

  await prisma.sentence.delete({
    where: { id: sentenceId },
  });
}

/**
 * Retrieves all saved sentences of a user for a specific lesson.
 */
export async function getLessonSentences(
  userId: string,
  lessonId: string
): Promise<Sentence[]> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!lessonId || typeof lessonId !== "string") {
    throw new ValidationError("Lesson ID is required");
  }

  return prisma.sentence.findMany({
    where: {
      userId,
      lessonId,
    },
    orderBy: [
      { timecode: "asc" },
      { createdAt: "asc" },
    ],
  });
}

/**
 * Updates video watch progress (timecode and optional completed status).
 * Upserts UserLessonProgress and updates lastWatchedLessonId in UserCourse.
 */
export async function updateWatchProgress(
  userId: string,
  courseId: string,
  lessonId: string,
  timecode: number,
  isCompleted?: boolean
): Promise<void> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }
  if (!lessonId || typeof lessonId !== "string") {
    throw new ValidationError("Lesson ID is required");
  }
  if (typeof timecode !== "number" || Number.isNaN(timecode) || timecode < 0) {
    throw new ValidationError("Timecode must be a non-negative number");
  }

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
  });

  if (!lesson) {
    throw new NotFoundError("Lesson");
  }

  const resolvedCourseId = courseId || lesson.courseId;
  const roundedTimecode = Math.floor(timecode);

  await prisma.userLessonProgress.upsert({
    where: {
      userId_lessonId: { userId, lessonId },
    },
    create: {
      userId,
      courseId: resolvedCourseId,
      lessonId,
      timecode: roundedTimecode,
      isCompleted: isCompleted ?? false,
    },
    update: {
      courseId: resolvedCourseId,
      timecode: roundedTimecode,
      ...(isCompleted !== undefined ? { isCompleted } : {}),
    },
  });

  await prisma.userCourse.updateMany({
    where: {
      userId,
      courseId: resolvedCourseId,
    },
    data: {
      lastWatchedLessonId: lessonId,
    },
  });
}

/**
 * Retrieves user video watching history ordered by updatedAt descending.
 * Includes associated lesson and course.
 */
export async function getVideoHistory(
  userId: string
): Promise<UserLessonProgressWithDetails[]> {
  if (!userId || typeof userId !== "string") {
    throw new ValidationError("User ID is required");
  }

  return prisma.userLessonProgress.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: {
      lesson: true,
      course: true,
    },
  });
}
