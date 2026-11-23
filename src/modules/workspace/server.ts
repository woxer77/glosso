export {
  getWorkspaceLesson,
  saveSentence,
  deleteSentence,
  getLessonSentences,
  updateWatchProgress,
  getVideoHistory,
} from "./services/workspace-service";

export type {
  WorkspaceLessonData,
  WorkspaceService,
  UserLessonProgressWithDetails,
} from "./types/workspace";
