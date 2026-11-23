export type {
  WorkspaceLessonData,
  WorkspaceService,
  UserLessonProgressWithDetails,
} from "./types/workspace";

export {
  getWorkspaceLesson,
  saveSentence,
  deleteSentence,
  getLessonSentences,
  updateWatchProgress,
  getVideoHistory,
} from "./server";
