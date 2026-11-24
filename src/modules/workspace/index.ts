export { WorkspaceLayout } from "./components/workspace-layout";
export { WorkspaceView } from "./components/workspace-view";
export { StudioHeader } from "./components/studio-header";
export { QuickSwitcherPopover } from "./components/quick-switcher-popover";
export { ResizeDivider } from "./components/resize-divider";
export { PlayerCenter } from "./components/player-center";
export { SentencesHistory } from "./components/sentences-history";
export { SentenceItem } from "./components/sentence-item";
export { TokenizedSentence } from "./components/tokenized-sentence";
export { WordPopover } from "./components/word-popover";
export { TypingBar } from "./components/typing-bar";
export { HistoryDrawer } from "./components/history-drawer";
export { PlaylistDrawer } from "./components/playlist-drawer";
export { HotkeysModal, type HotkeysModalProps } from "./components/hotkeys-modal";
export { usePlayerStore } from "./store/player-store";
export { formatDuration } from "./lib/format";
export { computeLessonWindow, type LessonWindowOptions, type LessonWindowResult } from "./lib/lesson-window";

export type { HistoryDrawerProps } from "./components/history-drawer";
export type {
  PlaylistDrawerProps,
  PlaylistLessonItem,
  PlaylistFilterType,
} from "./components/playlist-drawer";

export type {
  TokenizedSentenceProps,
} from "./components/tokenized-sentence";
export type {
  WordPopoverProps,
  WordPopoverItemData,
  WordPopoverTargetRect,
} from "./components/word-popover";

export type {
  QuickSwitcherLesson,
  StudioLessonItem,
  WorkspaceLessonData,
  WorkspaceService,
  UserLessonProgressWithDetails,
} from "./types/workspace";

export type { YouTubePlayerInstance, PlayerStore } from "./types/player";
