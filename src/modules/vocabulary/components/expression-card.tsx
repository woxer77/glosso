"use client";

import type { VocabularyItem } from "../types/vocabulary";
import type { DragHandleAttributes } from "./dnd/draggable-card";
import { VocabularyCard } from "./vocabulary-card";

export interface ExpressionCardProps {
  item: VocabularyItem;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onDelete: (id: string) => void;
  isDeleting?: boolean;
  dragHandleProps?: DragHandleAttributes;
}

export function ExpressionCard({
  item,
  isExpanded = false,
  onToggleExpand,
  onDelete,
  isDeleting = false,
  dragHandleProps,
}: ExpressionCardProps) {
  return (
    <VocabularyCard
      item={item}
      isExpanded={isExpanded}
      onToggleExpand={onToggleExpand}
      onDelete={onDelete}
      isDeleting={isDeleting}
      variant="expression"
      dragHandleProps={dragHandleProps}
    />
  );
}
