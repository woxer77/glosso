import type {
  Course,
  Lesson,
  Sentence,
  UserLessonProgress,
} from "@prisma/client";

export interface QuickSwitcherLesson {
  id: string;
  lessonNumber: number;
  title: string;
  duration: number;
  isUnavailable?: boolean;
  isCompleted?: boolean;
  timecode?: number;
}

export type StudioLessonItem = QuickSwitcherLesson;

export interface WorkspaceLessonSummary
  extends Pick<
    Lesson,
    "id" | "lessonNumber" | "title" | "duration" | "thumbnailUrl" | "isUnavailable"
  > {
  isCompleted?: boolean;
  timecode?: number;
}

export interface WorkspaceLessonData {
  course: Course;
  lesson: Lesson;
  allLessons: WorkspaceLessonSummary[];
  sentences: Sentence[];
  lastTimecode: number;
}

export interface UserLessonProgressWithDetails extends UserLessonProgress {
  lesson: Lesson;
  course: Course;
}

export interface WorkspaceService {
  getWorkspaceLesson(
    userId: string,
    courseId: string,
    lessonId: string
  ): Promise<WorkspaceLessonData>;
  saveSentence(
    userId: string,
    lessonId: string,
    text: string,
    timecode: number
  ): Promise<Sentence>;
  deleteSentence(userId: string, sentenceId: string): Promise<void>;
  updateWatchProgress(
    userId: string,
    courseId: string,
    lessonId: string,
    timecode: number,
    isCompleted?: boolean
  ): Promise<void>;
  getVideoHistory(userId: string): Promise<UserLessonProgressWithDetails[]>;
}
