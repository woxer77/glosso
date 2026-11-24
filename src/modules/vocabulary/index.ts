export type {
  VocabularyType,
  MasteryLevel,
  ContextExample,
  VocabularyItem,
  VocabularyItemWithExamples,
  VocabularyFilter,
  AddVocabularyInput,
  UpdateVocabularyInput,
  UpdateMasteryInput,
  VocabularyService,
} from "./types/vocabulary";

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
