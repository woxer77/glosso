export {
  getVocabulary,
  getVocabularyItemById,
  addVocabularyItem,
  updateMastery,
  updateVocabularyItem,
  deleteVocabularyItem,
} from "./services/vocabulary-service";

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
