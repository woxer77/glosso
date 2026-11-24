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
export { getCefrBadgeClass } from "./lib/cefr";
export type { ExpressionCardProps } from "./components/expression-card";
export type { AddExpressionModalProps } from "./components/add-expression-modal";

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
