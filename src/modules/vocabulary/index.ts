export type {
  VocabularyType,
  MasteryLevel,
  VocabularyModalInitialValues,
  ContextExample,
  VocabularyItem,
  VocabularyItemWithExamples,
  VocabularyFilter,
  AddVocabularyInput,
  UpdateVocabularyInput,
  UpdateMasteryInput,
  VocabularyService,
} from "./types/vocabulary";

export {
  AddVocabularyModal,
  type AddVocabularyModalProps,
} from "./components/add-vocabulary-modal";
export { ExpressionsPanel } from "./components/expressions-panel";
export { ExpressionCard } from "./components/expression-card";
export { AddExpressionModal } from "./components/add-expression-modal";
export type { ExpressionCardProps } from "./components/expression-card";
export type { AddExpressionModalProps } from "./components/add-expression-modal";

export { WordsPanel } from "./components/words-panel";
export { WordCard } from "./components/word-card";
export { AddWordModal } from "./components/add-word-modal";
export type { WordCardProps } from "./components/word-card";
export type { AddWordModalProps } from "./components/add-word-modal";

export { VocabularyDndContext } from "./components/dnd/vocabulary-dnd-context";
export { DroppableColumn } from "./components/dnd/droppable-column";
export { DraggableCard } from "./components/dnd/draggable-card";
export type { VocabularyDndContextProps } from "./components/dnd/vocabulary-dnd-context";
export type { DroppableColumnProps } from "./components/dnd/droppable-column";
export type { DraggableCardProps } from "./components/dnd/draggable-card";

export { CEFR_LEVELS, getCefrBadgeClass } from "./lib/cefr";
export type { CefrLevel } from "./lib/cefr";

export {
  fetchVocabularyApi,
  addVocabularyApi,
  updateMasteryApi,
  deleteVocabularyApi,
  useVocabularyQuery,
  useAddVocabularyMutation,
  useDeleteVocabularyMutation,
  useUpdateMasteryMutation,
} from "./api/vocabulary-api";
