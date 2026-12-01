import type {
  MasteryLevel,
  VocabularyBatch,
  VocabularyItem,
} from "../types/vocabulary";

export interface GroupedBatchEntry {
  batch: VocabularyBatch;
  items: VocabularyItem[];
}

export interface GroupedVocabularyResult {
  counts: Record<MasteryLevel, number>;
  filteredBatches: GroupedBatchEntry[];
  filteredUnbatchedItems: VocabularyItem[];
  hasVisibleContent: boolean;
}

export function groupVocabularyWithBatches(
  items: VocabularyItem[],
  batches: VocabularyBatch[],
  activeFilter: MasteryLevel,
  searchQuery: string
): GroupedVocabularyResult {
  const counts: Record<MasteryLevel, number> = {
    weak: 0,
    medium: 0,
    strong: 0,
  };

  for (const item of items) {
    counts[item.mastery] += 1;
  }

  const query = searchQuery.trim().toLowerCase();
  const activeBatches = batches.filter((b) => b.mastery === activeFilter);
  const allBatchIds = new Set(batches.map((b) => b.id));

  const itemsByBatchId = new Map<string, VocabularyItem[]>();
  const unbatchedItems: VocabularyItem[] = [];

  for (const item of items) {
    if (item.batchId && allBatchIds.has(item.batchId)) {
      const list = itemsByBatchId.get(item.batchId) ?? [];
      list.push(item);
      itemsByBatchId.set(item.batchId, list);
    } else if (item.mastery === activeFilter) {
      unbatchedItems.push(item);
    }
  }

  const filteredBatches: GroupedBatchEntry[] = [];
  for (const batch of activeBatches) {
    const batchItems = itemsByBatchId.get(batch.id) ?? [];
    if (!query) {
      filteredBatches.push({ batch, items: batchItems });
      continue;
    }

    const titleMatches = batch.title.toLowerCase().includes(query);
    const matchingItems = batchItems.filter(
      (item) =>
        item.text.toLowerCase().includes(query) ||
        item.translation.toLowerCase().includes(query)
    );

    if (titleMatches) {
      filteredBatches.push({ batch, items: batchItems });
    } else if (matchingItems.length > 0) {
      filteredBatches.push({ batch, items: matchingItems });
    }
  }

  const filteredUnbatchedItems = query
    ? unbatchedItems.filter(
        (item) =>
          item.text.toLowerCase().includes(query) ||
          item.translation.toLowerCase().includes(query)
      )
    : unbatchedItems;

  return {
    counts,
    filteredBatches,
    filteredUnbatchedItems,
    hasVisibleContent:
      filteredBatches.length > 0 || filteredUnbatchedItems.length > 0,
  };
}
