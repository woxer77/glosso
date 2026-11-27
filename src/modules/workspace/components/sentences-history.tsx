"use client";

import { useState } from "react";
import { Play, Quote } from "lucide-react";
import type { Sentence } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/modules/i18n";
import { isOptimisticSentenceId } from "../api/workspace-api";
import { formatDuration } from "../lib/format";
import { SentenceItem } from "./sentence-item";
import type { HighlightVocabularyItem } from "../lib/vocabulary-highlight";

export interface SentencesHistoryProps {
  sentences: Sentence[];
  onJumpToTime: (timecode: number) => void;
  onDeleteSentence: (sentenceId: string) => void;
  onAddVocabulary?: (item: {
    text: string;
    type: "word" | "expression";
    contextSentence: string;
  }) => void;
  vocabularyItems?: readonly HighlightVocabularyItem[];
  nativeLangLabel?: string;
  speechLang?: string;
  deletingSentenceId?: string | null;
  savedTimecode?: number;
  hasResumed?: boolean;
  onJumpToSavedTime?: () => void;
}

export function SentencesHistory({
  sentences,
  onJumpToTime,
  onDeleteSentence,
  onAddVocabulary,
  vocabularyItems,
  nativeLangLabel,
  speechLang,
  deletingSentenceId,
  savedTimecode = 0,
  hasResumed,
  onJumpToSavedTime,
}: SentencesHistoryProps) {
  const { t } = useTranslation();
  const [localHasResumed, setLocalHasResumed] = useState(false);
  const isResumed = hasResumed ?? localHasResumed;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-bg overflow-hidden relative">
      <div className="px-4 h-12 border-b border-border bg-surface flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-heading font-bold text-xs sm:text-sm text-text">
            {t("workspace.sentencesHistory")}
          </span>
        </div>

        {savedTimecode > 0 && !isResumed && (
          <Button
            id="resume-timecode-btn"
            variant="outline"
            size="sm"
            onClick={() => {
              setLocalHasResumed(true);
              onJumpToSavedTime?.();
            }}
            leftIcon={<Play className="w-3 h-3 fill-current text-brand" />}
            className="h-7 px-2.5 text-[11px] font-mono border-border hover:border-brand/50 hover:text-brand"
            title={t("workspace.resumeTitle", { time: formatDuration(savedTimecode) })}
          >
            {t("workspace.resume", { time: formatDuration(savedTimecode) })}
          </Button>
        )}
      </div>

      <div id="sentences-list" className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
        {sentences.length === 0 ? (
          <div className="h-full min-h-[140px] flex flex-col items-center justify-center p-6 text-center text-text-dim gap-2">
            <div className="w-10 h-10 rounded-xl bg-surface-subtle flex items-center justify-center text-text-dim border border-border">
              <Quote className="w-5 h-5 opacity-60" />
            </div>
            <p className="text-xs font-medium text-text-muted">{t("workspace.noSentencesTitle")}</p>
            <p className="text-[11px] text-text-dim max-w-xs leading-normal">
              {t("workspace.noSentencesHint")}
            </p>
          </div>
        ) : (
          sentences.map((sentence, idx) => (
            <SentenceItem
              key={sentence.id}
              sentence={sentence}
              index={sentences.length - idx}
              onJump={onJumpToTime}
              onDelete={onDeleteSentence}
              onAddVocabulary={onAddVocabulary}
              vocabularyItems={vocabularyItems}
              nativeLangLabel={nativeLangLabel}
              speechLang={speechLang}
              isDeleting={deletingSentenceId === sentence.id}
              isPending={isOptimisticSentenceId(sentence.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
