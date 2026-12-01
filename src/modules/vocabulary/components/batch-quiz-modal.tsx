"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, RotateCcw, Sparkles, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
  return value.trim().replace(/\s+/g, " ").toLowerCase();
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
  return acceptedAnswers.some(
    (candidate) => normalizeQuizAnswer(candidate) === normalizedUser
  );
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
  submittedRecord: QuizAnswerRecord | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onAnswerChange: (value: string) => void;
  onSubmitAnswer: () => void;
  onSkip: () => void;
  onNext: () => void;
}

function QuizQuestionStep({
  question,
  currentIndex,
  totalCount,
  answerInput,
  submittedRecord,
  inputRef,
  onAnswerChange,
  onSubmitAnswer,
  onSkip,
  onNext,
}: QuizQuestionStepProps) {
  const { t } = useTranslation();
  const isLastQuestion = currentIndex + 1 >= totalCount;
  const progressPercent = Math.round(((currentIndex + 1) / totalCount) * 100);

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (submittedRecord) {
      onNext();
      return;
    }
    if (answerInput.trim()) {
      onSubmitAnswer();
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      <div className="space-y-2">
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

      <div className="rounded-2xl border border-border bg-bg p-4 space-y-2">
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-brand/10 text-brand">
          {t(
            question.direction === "source_to_target"
              ? "vocabulary.batchQuizDirectionSourceToTarget"
              : "vocabulary.batchQuizDirectionTargetToSource"
          )}
        </span>
        <p className="font-heading font-bold text-lg text-text break-words">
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
          readOnly={Boolean(submittedRecord)}
          value={answerInput}
          onChange={(e) => onAnswerChange(e.target.value)}
          placeholder={t("vocabulary.batchQuizAnswerPlaceholder")}
          className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:border-brand read-only:opacity-80"
        />
      </div>

      <div aria-live="polite" className="min-h-6">
        {submittedRecord && (
          <div
            className={cn(
              "flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium",
              submittedRecord.isCorrect
                ? "border-status-strong/40 bg-status-strong/10 text-status-strong"
                : "border-status-weak/40 bg-status-weak/10 text-status-weak"
            )}
          >
            {submittedRecord.isCorrect ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span className="break-words">
              {submittedRecord.isCorrect
                ? t("vocabulary.batchQuizCorrectFeedback")
                : t("vocabulary.batchQuizWrongFeedback", {
                    answer: question.displayAnswer,
                  })}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
        {!submittedRecord ? (
          <>
            <Button type="button" variant="outline" onClick={onSkip}>
              {t("vocabulary.batchQuizSkipBtn")}
            </Button>
            <Button
              type="submit"
              id="batch-quiz-check-btn"
              disabled={!answerInput.trim()}
            >
              {t("vocabulary.batchQuizCheckBtn")}
            </Button>
          </>
        ) : (
          <Button type="submit" id="batch-quiz-next-btn" autoFocus>
            {t(
              isLastQuestion
                ? "vocabulary.batchQuizFinishBtn"
                : "vocabulary.batchQuizNextBtn"
            )}
          </Button>
        )}
      </div>
    </form>
  );
}

interface QuizResultsViewProps {
  summary: QuizResultSummary;
  onRetry: () => void;
  onClose: () => void;
}

function QuizResultsView({ summary, onRetry, onClose }: QuizResultsViewProps) {
  const { t } = useTranslation();

  return (
    <div id="batch-quiz-results" className="space-y-4">
      <div className="rounded-2xl border border-border bg-bg p-4 text-center space-y-1.5">
        <div className="w-10 h-10 rounded-full bg-brand/15 text-brand mx-auto flex items-center justify-center">
          <Sparkles className="w-5 h-5" aria-hidden="true" />
        </div>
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
            {summary.mistakes.map((mistake) => (
              <li
                key={`${mistake.question.item.id}-${mistake.question.direction}`}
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

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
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
  const [submittedRecord, setSubmittedRecord] =
    useState<QuizAnswerRecord | null>(null);

  const canRunQuiz = isOpen && Boolean(batch) && items.length >= QUIZ_MIN_ITEMS;
  const sessionKey = canRunQuiz && batch ? batch.id : null;

  const resetQuizState = (sourceItems: VocabularyItem[]) => {
    setQuestions(buildQuizQuestions(sourceItems));
    setCurrentIndex(0);
    setAnswerInput("");
    setRecords([]);
    setSubmittedRecord(null);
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
    if (!canRunQuiz || !mounted || submittedRecord) return;
    const frameId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frameId);
  }, [canRunQuiz, mounted, currentIndex, submittedRecord]);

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
  const isFinished = records.length >= activeQuestions.length && !submittedRecord;
  const currentQuestion = activeQuestions[currentIndex];

  const recordAnswer = (rawAnswer: string) => {
    if (!currentQuestion || submittedRecord) return;
    const isCorrect = checkQuizAnswer(currentQuestion, rawAnswer);
    const entry: QuizAnswerRecord = {
      question: currentQuestion,
      userAnswer: rawAnswer.trim(),
      isCorrect,
    };
    setSubmittedRecord(entry);
    setRecords((prev) => [...prev, entry]);
  };

  const handleNext = () => {
    setSubmittedRecord(null);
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
      className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-3xl border border-border bg-surface text-text p-0 shadow-2xl overscroll-contain backdrop:bg-black/65 backdrop:backdrop-blur-xs backdrop:overflow-hidden backdrop:overscroll-contain animate-in fade-in zoom-in-95 duration-150"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-3.5 mb-4 border-b border-border">
          <div className="min-w-0">
            <h1
              id="batch-quiz-title"
              className="font-heading font-bold text-base sm:text-lg text-text tracking-tight truncate"
            >
              {t("vocabulary.batchQuizTitle")} · {batch.title}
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
            submittedRecord={submittedRecord}
            inputRef={inputRef}
            onAnswerChange={setAnswerInput}
            onSubmitAnswer={() => recordAnswer(answerInput)}
            onSkip={() => recordAnswer("")}
            onNext={handleNext}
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
