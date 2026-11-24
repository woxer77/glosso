"use client";

import { Trash2 } from "lucide-react";
import type { Sentence } from "@prisma/client";
import { formatDuration } from "../lib/format";

interface SentenceItemProps {
  sentence: Sentence;
  index: number;
  onJump: (timecode: number) => void;
  onDelete: (sentenceId: string) => void;
  isDeleting?: boolean;
}

export function SentenceItem({
  sentence,
  index,
  onJump,
  onDelete,
  isDeleting = false,
}: SentenceItemProps) {
  return (
    <div
      className="sentence-card px-3.5 py-2.5 rounded-xl border border-border bg-surface hover:border-brand/40 transition-all shadow-xs flex items-center justify-between gap-3 group"
      data-id={sentence.id}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <span className="sentence-index font-mono text-xs font-bold text-text-dim shrink-0">
          #{index}
        </span>
        <p className="sentence-content text-xs sm:text-sm text-text font-body truncate flex items-center gap-0.5 min-w-0">
          {sentence.text}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onJump(sentence.timecode)}
          className="sentence-timecode px-2 py-0.5 rounded font-mono text-xs font-semibold bg-surface-subtle text-text-muted border border-border cursor-pointer hover:bg-brand hover:text-brand-fg transition-colors"
          title={`Jump video to ${formatDuration(sentence.timecode)}`}
        >
          {formatDuration(sentence.timecode)}
        </button>

        <button
          type="button"
          onClick={() => onDelete(sentence.id)}
          disabled={isDeleting}
          className="delete-sentence-btn w-7 h-7 rounded-lg text-text-dim hover:text-status-weak hover:bg-surface-hover flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          title="Delete sentence"
          aria-label="Delete sentence"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
