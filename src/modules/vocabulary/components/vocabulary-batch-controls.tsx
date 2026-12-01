"use client";

import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import type { VocabularyItem } from "../types/vocabulary";

export interface UnbatchedDropZoneProps {
  id: string;
  children: React.ReactNode;
}

export function UnbatchedDropZone({ id, children }: UnbatchedDropZoneProps) {
  const { t } = useTranslation();
  const { active, isOver, setNodeRef } = useDroppable({
    id,
    data: { kind: "unbatched" },
  });

  const draggedItem = active?.data.current?.item as VocabularyItem | undefined;
  const showUnlinkHint = Boolean(draggedItem?.batchId);

  return (
    <div
      ref={setNodeRef}
      data-droppable-id={id}
      className={cn(
        "space-y-3.5 rounded-xl transition-all",
        showUnlinkHint &&
          (isOver
            ? "p-2.5 border-2 border-dashed border-brand bg-brand/5"
            : "p-2.5 border border-dashed border-border/80 bg-surface-subtle/30")
      )}
    >
      {showUnlinkHint && (
        <div className="text-[11px] font-medium text-text-muted text-center py-1">
          {t("vocabulary.batchDropUnlinkHint")}
        </div>
      )}
      {children}
    </div>
  );
}
