/**
 * Dashboard course card composite representation.
 */
export interface UserCourseCardData {
  id: string; // id of UserCourse record
  courseId: string;
  youtubePlaylistId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  author: string;
  totalLessons: number;
  lastWatchedLesson?: {
    id: string;
    lessonNumber: number;
    title: string;
    duration: number;
  } | null;
  lastWatchedTimecode: number; // pulled from UserLessonProgress for lastWatchedLesson
  progressPercent: number; // 0..100
}

/**
 * Dashboard aggregate summary counters.
 */
export interface DashboardSummary {
  totalCourses: number;
  totalSavedWords: number;
}

/**
 * Course recommendation chip item representation.
 */
export interface RecommendationItem {
  title: string;
  channel: string;
  url: string;
  dotClass: string;
}


