"use client";

import { Trash2 } from "lucide-react";
import type { Sentence } from "@prisma/client";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/modules/i18n";
import { isOptimisticSentenceId } from "../api/workspace-api";
import { formatDuration } from "../lib/format";
import { TokenizedSentence } from "./tokenized-sentence";
import type { HighlightVocabularyItem } from "../lib/vocabulary-highlight";

interface SentenceItemProps {
  sentence: Sentence;
  index: number;
  onJump: (timecode: number) => void;
  onDelete: (sentenceId: string) => void;
  onAddVocabulary?: (item: {
    text: string;
    type: "word" | "expression";
    contextSentence: string;
  }) => void;
  vocabularyItems?: readonly HighlightVocabularyItem[];
  nativeLangLabel?: string;
  speechLang?: string;
  isDeleting?: boolean;
  isPending?: boolean;
}

export function SentenceItem({
  sentence,
  index,
  onJump,
  onDelete,
  onAddVocabulary,
  vocabularyItems,
  nativeLangLabel,
  speechLang,
  isDeleting = false,
  isPending = false,
}: SentenceItemProps) {
  const { t } = useTranslation();
  const pending = isPending || isOptimisticSentenceId(sentence.id);
  const deleteDisabled = isDeleting || pending;

  return (
    <div
      className={cn(
        "sentence-card px-3.5 py-2.5 rounded-xl border border-border bg-surface hover:border-brand/40 transition-all shadow-xs flex items-center justify-between gap-3 group",
        pending && "opacity-75"
      )}
      data-id={sentence.id}
      data-pending={pending ? "true" : undefined}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <span className="sentence-index font-mono text-xs font-bold text-text-dim shrink-0">
          #{index}
        </span>
        <TokenizedSentence
          text={sentence.text}
          sentenceId={sentence.id}
          nativeLangLabel={nativeLangLabel}
          speechLang={speechLang}
          vocabularyItems={vocabularyItems}
          onAddVocabulary={onAddVocabulary}
        />
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onJump(sentence.timecode)}
          className="sentence-timecode px-2 py-0.5 rounded font-mono text-xs font-semibold bg-surface-subtle text-text-muted border border-border cursor-pointer hover:bg-brand hover:text-brand-fg transition-colors"
          title={t("workspace.jumpVideoTo", { time: formatDuration(sentence.timecode) })}
        >
          {formatDuration(sentence.timecode)}
        </button>

        <button
          type="button"
          onClick={() => onDelete(sentence.id)}
          disabled={deleteDisabled}
          className="delete-sentence-btn w-7 h-7 rounded-lg text-text-dim hover:text-status-weak hover:bg-surface-hover flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          title={pending ? t("workspace.savingSentence") : t("workspace.deleteSentence")}
          aria-label={pending ? t("workspace.savingSentence") : t("workspace.deleteSentence")}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
