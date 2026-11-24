"use client";

import { Quote } from "lucide-react";
import type { Sentence } from "@prisma/client";
import { SentenceItem } from "./sentence-item";

interface SentencesHistoryProps {
  sentences: Sentence[];
  onJumpToTime: (timecode: number) => void;
  onDeleteSentence: (sentenceId: string) => void;
  onAddVocabulary?: (item: {
    text: string;
    type: "word" | "expression";
    contextSentence: string;
  }) => void;
  deletingSentenceId?: string | null;
}

export function SentencesHistory({
  sentences,
  onJumpToTime,
  onDeleteSentence,
  onAddVocabulary,
  deletingSentenceId,
}: SentencesHistoryProps) {
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-bg overflow-hidden relative">
      <div className="px-4 py-2.5 border-b border-border bg-surface flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-heading font-bold text-xs sm:text-sm text-text">
            Sentences History
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-surface-subtle border border-border text-text-muted">
            {sentences.length}
          </span>
        </div>
      </div>

      <div id="sentences-list" className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
        {sentences.length === 0 ? (
          <div className="h-full min-h-[140px] flex flex-col items-center justify-center p-6 text-center text-text-dim gap-2">
            <div className="w-10 h-10 rounded-xl bg-surface-subtle flex items-center justify-center text-text-dim border border-border">
              <Quote className="w-5 h-5 opacity-60" />
            </div>
            <p className="text-xs font-medium text-text-muted">No sentences saved yet</p>
            <p className="text-[11px] text-text-dim max-w-xs leading-normal">
              Type what you hear into the typing bar below and press Enter to save.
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
              isDeleting={deletingSentenceId === sentence.id}
            />
          ))
        )}
      </div>
    </div>
  );
}
