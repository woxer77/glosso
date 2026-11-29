"use client";

import type { VocabularyItem } from "../types/vocabulary";
import type { DragHandleAttributes } from "./dnd/draggable-card";
import { VocabularyCard } from "./vocabulary-card";

export interface WordCardProps {
  item: VocabularyItem;
  isExpanded?: boolean;
  isSwapped?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
  dragHandleProps?: DragHandleAttributes;
}

export function WordCard({
  item,
  isExpanded = false,
  isSwapped = false,
  onToggleExpand,
  onDelete,
  isDeleting = false,
  dragHandleProps,
}: WordCardProps) {
  return (
    <VocabularyCard
      item={item}
      isExpanded={isExpanded}
      isSwapped={isSwapped}
      onToggleExpand={onToggleExpand}
      onDelete={onDelete}
      isDeleting={isDeleting}
      variant="word"
      dragHandleProps={dragHandleProps}
    />
  );
}
