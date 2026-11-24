export { WorkspaceLayout } from "./components/workspace-layout";
export { WorkspaceView } from "./components/workspace-view";
export { StudioHeader } from "./components/studio-header";
export { QuickSwitcherPopover } from "./components/quick-switcher-popover";
export { ResizeDivider } from "./components/resize-divider";
export { PlayerCenter } from "./components/player-center";
export { SentencesHistory } from "./components/sentences-history";
export { SentenceItem } from "./components/sentence-item";
export { TypingBar } from "./components/typing-bar";
export { usePlayerStore } from "./store/player-store";
export { formatDuration } from "./lib/format";

export type {
  QuickSwitcherLesson,
  StudioLessonItem,
  WorkspaceLessonData,
  WorkspaceService,
  UserLessonProgressWithDetails,
} from "./types/workspace";

export type { YouTubePlayerInstance, PlayerStore } from "./types/player";
