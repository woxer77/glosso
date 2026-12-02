"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/modules/i18n";
import {
  QUIZ_MIN_ITEMS,
  type VocabularyBatch,
  type VocabularyItem,
} from "../types/vocabulary";

export type QuizDirection = "source_to_target" | "target_to_source";

export interface QuizQuestion {
  item: VocabularyItem;
  direction: QuizDirection;
  promptText: string;
  acceptedAnswers: string[];
  displayAnswer: string;
}

export interface QuizAnswerRecord {
  question: QuizQuestion;
  userAnswer: string;
  isCorrect: boolean;
}

export interface QuizResultSummary {
  correctCount: number;
  totalCount: number;
  percentage: number;
  mistakes: QuizAnswerRecord[];
}

export interface BatchQuizModalProps {
  isOpen: boolean;
  batch: VocabularyBatch | null;
  items: VocabularyItem[];
  onClose: () => void;
}

export function normalizeQuizAnswer(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[—–]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[¡¿"']+|[.!?,;:"']+$/g, "")
    .trim()
    .toLowerCase();
}

const CYRILLIC_TO_LATIN_LOWERCASE_HOMOGLYPHS: Record<string, string> = {
  "\u0430": "a", // Cyrillic small a
  "\u0435": "e", // Cyrillic small ie
  "\u0456": "i", // Cyrillic small byelorussian-ukrainian i
  "\u0458": "j", // Cyrillic small je
  "\u043E": "o", // Cyrillic small o
  "\u0440": "p", // Cyrillic small er
  "\u0441": "c", // Cyrillic small es
  "\u0455": "s", // Cyrillic small dze
  "\u0443": "y", // Cyrillic small u
  "\u0445": "x", // Cyrillic small ha
};

const MIXED_SCRIPT_UPPERCASE_HOMOGLYPHS: Record<string, string> = {
  "\u0412": "B", // Cyrillic capital ve
  "\u041A": "K", // Cyrillic capital ka
  "\u041C": "M", // Cyrillic capital em
  "\u041D": "H", // Cyrillic capital en
  "\u0422": "T", // Cyrillic capital te
};

function stripPunctuationForComparison(value: string): string {
  return value
    .replace(/[.!?,;:"()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function foldQuizHomoglyphs(rawValue: string): string {
  // Fold uppercase-only lookalikes (e.g. В -> B) only inside tokens that already mix in Latin letters,
  // so capitalized pure-Cyrillic words remain distinct from unrelated letters.
  const withMixedUppercaseFolded = rawValue.replace(/\p{L}+/gu, (word) =>
    /[a-zA-Z]/.test(word)
      ? word.replace(
          /[\u0412\u041A\u041C\u041D\u0422]/g,
          (char) => MIXED_SCRIPT_UPPERCASE_HOMOGLYPHS[char] ?? char
        )
      : word
  );

  return normalizeQuizAnswer(withMixedUppercaseFolded).replace(
    /[\u0430\u0435\u0456\u0458\u043E\u0440\u0441\u0455\u0443\u0445]/g,
    (char) => CYRILLIC_TO_LATIN_LOWERCASE_HOMOGLYPHS[char] ?? char
  );
}

export function getTranslationVariants(item: VocabularyItem): string[] {
  const seen = new Set<string>();
  const variants: string[] = [];

  const pushCandidate = (raw: string | undefined | null) => {
    const trimmed = raw?.trim();
    if (!trimmed) return;
    const normalized = normalizeQuizAnswer(trimmed);
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    variants.push(trimmed);
  };

  if (item.translation) {
    pushCandidate(item.translation);
    for (const part of item.translation.split(/[,;\n]+/)) {
      pushCandidate(part);
    }
  }

  if (Array.isArray(item.translationDetails)) {
    for (const detail of item.translationDetails) {
      if (!detail?.text) continue;
      pushCandidate(detail.text);
      for (const part of detail.text.split(/[,;\n]+/)) {
        pushCandidate(part);
      }
    }
  }

  return variants;
}

export function getAcceptedQuizAnswers(
  item: VocabularyItem,
  direction: QuizDirection
): string[] {
  if (direction === "target_to_source") {
    const source = item.text.trim();
    return source ? [source] : [];
  }
  return getTranslationVariants(item);
}

export function isQuizAnswerCorrect(
  userAnswer: string,
  acceptedAnswers: readonly string[]
): boolean {
  const normalizedUser = normalizeQuizAnswer(userAnswer);
  if (!normalizedUser) return false;
  if (
    acceptedAnswers.some(
      (candidate) => normalizeQuizAnswer(candidate) === normalizedUser
    )
  ) {
    return true;
  }

  const foldedUser = foldQuizHomoglyphs(userAnswer);
  if (
    foldedUser &&
    acceptedAnswers.some(
      (candidate) => foldQuizHomoglyphs(candidate) === foldedUser
    )
  ) {
    return true;
  }

  const strippedUser = stripPunctuationForComparison(foldedUser || normalizedUser);
  if (!strippedUser) return false;
  return acceptedAnswers.some((candidate) => {
    const strippedCandidate = stripPunctuationForComparison(
      foldQuizHomoglyphs(candidate)
    );
    return Boolean(strippedCandidate) && strippedCandidate === strippedUser;
  });
}

export function checkQuizAnswer(
  question: QuizQuestion,
  userAnswer: string
): boolean {
  return isQuizAnswerCorrect(userAnswer, question.acceptedAnswers);
}

export function shuffleQuizItems<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function buildQuizQuestions(
  items: readonly VocabularyItem[],
  rng: () => number = Math.random
): QuizQuestion[] {
  const shuffled = shuffleQuizItems(items, rng);

  return shuffled.map((item) => {
    const translationVariants = getTranslationVariants(item);
    const hasTranslation = translationVariants.length > 0;
    const direction: QuizDirection =
      hasTranslation && rng() >= 0.5 ? "target_to_source" : "source_to_target";

    if (direction === "target_to_source") {
      const promptText =
        item.translation.trim() || translationVariants.join(", ");
      const sourceText = item.text.trim();
      return {
        item,
        direction,
        promptText,
        acceptedAnswers: sourceText ? [sourceText] : [],
        displayAnswer: sourceText,
      };
    }

    const displayAnswer =
      item.translation.trim() || translationVariants.join(", ");
    return {
      item,
      direction,
      promptText: item.text.trim(),
      acceptedAnswers: translationVariants,
      displayAnswer,
    };
  });
}

export function summarizeQuizResults(
  records: readonly QuizAnswerRecord[]
): QuizResultSummary {
  const totalCount = records.length;
  const correctCount = records.filter((record) => record.isCorrect).length;
  const mistakes = records.filter((record) => !record.isCorrect);
  const percentage =
    totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return { correctCount, totalCount, percentage, mistakes };
}

interface QuizQuestionStepProps {
  question: QuizQuestion;
  currentIndex: number;
  totalCount: number;
  answerInput: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onAnswerChange: (value: string) => void;
  onSubmitAnswer: () => void;
  onSkip: () => void;
}

function QuizQuestionStep({
  question,
  currentIndex,
  totalCount,
  answerInput,
  inputRef,
  onAnswerChange,
  onSubmitAnswer,
  onSkip,
}: QuizQuestionStepProps) {
  const { t } = useTranslation();
  const isLastQuestion = currentIndex + 1 >= totalCount;
  const progressPercent = Math.round(((currentIndex + 1) / totalCount) * 100);

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (answerInput.trim()) {
      onSubmitAnswer();
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-2.5 sm:space-y-4">
      <div className="space-y-1.5 sm:space-y-2">
        <div className="flex items-center justify-between text-xs text-text-muted">
          <span className="font-semibold">
            {t("vocabulary.batchQuizProgress", {
              current: currentIndex + 1,
              total: totalCount,
            })}
          </span>
          <span className="tabular-nums font-medium">{progressPercent}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={currentIndex + 1}
          aria-valuemin={1}
          aria-valuemax={totalCount}
          className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-brand transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-bg p-3 sm:p-4 space-y-1 sm:space-y-2">
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-brand/10 text-brand">
          {t(
            question.direction === "source_to_target"
              ? "vocabulary.batchQuizDirectionSourceToTarget"
              : "vocabulary.batchQuizDirectionTargetToSource"
          )}
        </span>
        <p className="font-heading font-bold text-base sm:text-lg text-text break-words">
          {question.promptText}
        </p>
        {question.direction === "source_to_target" && question.item.ipa && (
          <p className="text-xs text-text-dim font-mono">{question.item.ipa}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="batch-quiz-answer-input"
          className="block text-xs font-semibold text-text mb-1.5"
        >
          {t("vocabulary.batchQuizAnswerLabel")}
        </label>
        <input
          ref={inputRef}
          id="batch-quiz-answer-input"
          type="text"
          autoFocus
          autoComplete="off"
          value={answerInput}
          onChange={(e) => onAnswerChange(e.target.value)}
          placeholder={t("vocabulary.batchQuizAnswerPlaceholder")}
          className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:border-brand"
        />
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2.5 sm:pt-3 border-t border-border">
        <Button type="button" variant="outline" onClick={onSkip}>
          {t("vocabulary.batchQuizSkipBtn")}
        </Button>
        <Button
          type="submit"
          id="batch-quiz-next-btn"
          disabled={!answerInput.trim()}
        >
          {t(
            isLastQuestion
              ? "vocabulary.batchQuizFinishBtn"
              : "vocabulary.batchQuizNextBtn"
          )}
        </Button>
      </div>
    </form>
  );
}

export interface QuizResultsViewProps {
  summary: QuizResultSummary;
  onRetry: () => void;
  onClose: () => void;
}

export function QuizResultsView({ summary, onRetry, onClose }: QuizResultsViewProps) {
  const { t } = useTranslation();

  return (
    <div id="batch-quiz-results" className="space-y-3 sm:space-y-4">
      <div className="rounded-2xl border border-border bg-bg p-3 sm:p-4 text-center space-y-1.5">
        <h2 className="font-heading font-bold text-base text-text">
          {t("vocabulary.batchQuizResultsTitle")}
        </h2>
        <p className="text-sm font-semibold text-brand tabular-nums">
          {t("vocabulary.batchQuizScoreSummary", {
            correct: summary.correctCount,
            total: summary.totalCount,
            percent: summary.percentage,
          })}
        </p>
      </div>

      {summary.mistakes.length === 0 ? (
        <div className="rounded-xl border border-status-strong/30 bg-status-strong/10 px-3.5 py-3 text-xs font-medium text-status-strong text-center">
          {t("vocabulary.batchQuizPerfect")}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-text-muted">
            {t("vocabulary.batchQuizMistakesTitle", {
              count: summary.mistakes.length,
            })}
          </p>
          <ul className="max-h-56 overflow-y-auto space-y-2 pr-1">
            {summary.mistakes.map((mistake, index) => (
              <li
                key={`${mistake.question.item.id}-${mistake.question.direction}-${index}`}
                className="rounded-xl border border-border bg-bg p-3 text-xs space-y-1"
              >
                <p className="font-heading font-bold text-text break-words">
                  {mistake.question.promptText}
                </p>
                <p className="text-status-weak break-words">
                  <span className="text-text-dim mr-1">
                    {t("vocabulary.batchQuizYourAnswer")}
                  </span>
                  {mistake.userAnswer.trim() ||
                    t("vocabulary.batchQuizSkippedValue")}
                </p>
                <p className="text-status-strong break-words">
                  <span className="text-text-dim mr-1">
                    {t("vocabulary.batchQuizExpectedAnswer")}
                  </span>
                  {mistake.question.displayAnswer}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-2.5 sm:pt-3 border-t border-border">
        <Button type="button" variant="outline" onClick={onClose}>
          {t("common.close")}
        </Button>
        <Button
          type="button"
          id="batch-quiz-retry-btn"
          onClick={onRetry}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />}
        >
          {t("vocabulary.batchQuizRetryBtn")}
        </Button>
      </div>
    </div>
  );
}

export function BatchQuizModal({
  isOpen,
  batch,
  items,
  onClose,
}: BatchQuizModalProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const initializedSessionKeyRef = useRef<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    buildQuizQuestions(items)
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerInput, setAnswerInput] = useState("");
  const [records, setRecords] = useState<QuizAnswerRecord[]>([]);

  const canRunQuiz = isOpen && Boolean(batch) && items.length >= QUIZ_MIN_ITEMS;
  const sessionKey = canRunQuiz && batch ? batch.id : null;

  const resetQuizState = (sourceItems: VocabularyItem[]) => {
    setQuestions(buildQuizQuestions(sourceItems));
    setCurrentIndex(0);
    setAnswerInput("");
    setRecords([]);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!sessionKey) {
      initializedSessionKeyRef.current = null;
      return;
    }
    // Guard against resetting active quiz progress when background ["vocabulary"] refetches recreate `items`
    if (initializedSessionKeyRef.current === sessionKey) {
      return;
    }
    initializedSessionKeyRef.current = sessionKey;
    resetQuizState(items);
  }, [sessionKey, items]);

  useEffect(() => {
    if (!canRunQuiz || !mounted) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    // Fallback light-dismiss for browsers lacking <dialog closedby="any">
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const isOutside = (event: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      const handlePointerDown = (event: PointerEvent) => {
        pressedOutside = isOutside(event);
      };
      const handlePointerUp = (event: PointerEvent) => {
        if (pressedOutside && isOutside(event)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
      return () => {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      };
    }
  }, [canRunQuiz, mounted]);

  useEffect(() => {
    if (!canRunQuiz || !mounted) return;
    const frameId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frameId);
  }, [canRunQuiz, mounted, currentIndex]);

  if (!canRunQuiz || !batch) {
    return null;
  }

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
      return;
    }
    onClose();
  };

  const handleNativeClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    onClose();
  };

  const activeQuestions =
    questions.length > 0 ? questions : buildQuizQuestions(items);
  const isFinished = records.length >= activeQuestions.length;
  const currentQuestion = activeQuestions[currentIndex];

  const recordAnswer = (rawAnswer: string) => {
    if (!currentQuestion) return;
    const isCorrect = checkQuizAnswer(currentQuestion, rawAnswer);
    const entry: QuizAnswerRecord = {
      question: currentQuestion,
      userAnswer: rawAnswer.trim(),
      isCorrect,
    };
    setRecords((prev) => [...prev, entry]);
    setAnswerInput("");
    setCurrentIndex((prev) => prev + 1);
  };

  const handleRetry = () => {
    resetQuizState(items);
  };

  const modalContent = (
    <dialog
      ref={dialogRef}
      id="batch-quiz-modal"
      aria-labelledby="batch-quiz-title"
      onClose={handleNativeClose}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto w-[calc(100%-1.5rem)] max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl border border-border bg-surface text-text p-0 shadow-2xl overscroll-contain backdrop:bg-black/65 backdrop:backdrop-blur-xs backdrop:overflow-hidden backdrop:overscroll-contain animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="p-3.5 sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 sm:pb-3.5 sm:mb-4 border-b border-border">
          <div className="min-w-0">
            <h1
              id="batch-quiz-title"
              className="font-heading font-bold text-base sm:text-lg text-text tracking-tight truncate"
            >
              {t("vocabulary.batchQuizTitle")}
            </h1>
          </div>

          <Button
            type="button"
            id="close-batch-quiz-btn"
            variant="outline"
            size="icon"
            onClick={requestClose}
            aria-label={t("vocabulary.batchQuizCloseAria")}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        {isFinished || !currentQuestion ? (
          <QuizResultsView
            summary={summarizeQuizResults(records)}
            onRetry={handleRetry}
            onClose={requestClose}
          />
        ) : (
          <QuizQuestionStep
            question={currentQuestion}
            currentIndex={currentIndex}
            totalCount={activeQuestions.length}
            answerInput={answerInput}
            inputRef={inputRef}
            onAnswerChange={setAnswerInput}
            onSubmitAnswer={() => recordAnswer(answerInput)}
            onSkip={() => recordAnswer("")}
          />
        )}
      </div>
    </dialog>
  );

  if (typeof document === "undefined") {
    return modalContent;
  }

  if (!mounted) return null;

  return createPortal(modalContent, document.body);
}
