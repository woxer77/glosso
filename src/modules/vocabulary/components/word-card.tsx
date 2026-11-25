"use client";

import type { VocabularyItem } from "../types/vocabulary";
import { VocabularyCard } from "./vocabulary-card";

export interface WordCardProps {
  item: VocabularyItem;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
}

export function WordCard({
  item,
  isExpanded = false,
  onToggleExpand,
  onDelete,
  isDeleting = false,
}: WordCardProps) {
  return (
    <VocabularyCard
      item={item}
      isExpanded={isExpanded}
      onToggleExpand={onToggleExpand}
      onDelete={onDelete}
      isDeleting={isDeleting}
      variant="word"
    />
  );
}
