"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Sentence } from "@prisma/client";
import type { WorkspaceLessonData } from "../types/workspace";

export async function fetchWorkspaceLessonApi(
  lessonId: string,
  courseId?: string
): Promise<WorkspaceLessonData> {
  const query = courseId ? `?courseId=${encodeURIComponent(courseId)}` : "";
  const response = await apiClient.get<WorkspaceLessonData>(
    `/api/lessons/${lessonId}${query}`
  );
  return response.data;
}

export function useWorkspaceLessonQuery(lessonId: string, courseId?: string) {
  return useQuery({
    queryKey: ["workspace-lesson", lessonId, courseId],
    queryFn: () => fetchWorkspaceLessonApi(lessonId, courseId),
    enabled: Boolean(lessonId),
  });
}

export async function createSentenceApi(
  lessonId: string,
  text: string,
  timecode: number
): Promise<Sentence> {
  const response = await apiClient.post<{ sentence?: Sentence } & Sentence>(
    `/api/lessons/${lessonId}/sentences`,
    { text, timecode }
  );
  return response.data.sentence || response.data;
}

export async function deleteSentenceApi(
  lessonId: string,
  sentenceId: string
): Promise<void> {
  await apiClient.delete(
    `/api/lessons/${lessonId}/sentences?sentenceId=${encodeURIComponent(sentenceId)}`
  );
}

export async function updateWatchProgressApi(
  lessonId: string,
  courseId: string,
  timecode: number,
  isCompleted?: boolean
): Promise<void> {
  await apiClient.post(`/api/lessons/${lessonId}/progress`, {
    courseId,
    timecode,
    isCompleted,
  });
}

export const OPTIMISTIC_SENTENCE_PREFIX = "optimistic-";

export interface OptimisticSentenceContext {
  previousData?: WorkspaceLessonData;
  tempId: string;
}

export function isOptimisticSentenceId(sentenceId: string): boolean {
  return sentenceId.startsWith(OPTIMISTIC_SENTENCE_PREFIX);
}

export function buildOptimisticSentenceId(existingSentences: Sentence[] = []): string {
  const baseId = `${OPTIMISTIC_SENTENCE_PREFIX}${Date.now()}`;
  if (!existingSentences.some((s) => s.id === baseId)) {
    return baseId;
  }
  return `${baseId}-${Math.random().toString(36).slice(2, 7)}`;
}

export function applyOptimisticSentence(
  old: WorkspaceLessonData | undefined,
  lessonId: string,
  text: string,
  timecode: number,
  tempId: string
): WorkspaceLessonData | undefined {
  if (!old) return old;
  const optimisticSentence: Sentence = {
    id: tempId,
    lessonId,
    userId: "optimistic",
    text,
    timecode,
    createdAt: new Date(),
  };
  return {
    ...old,
    sentences: [optimisticSentence, ...old.sentences],
  };
}

export function replaceOptimisticSentence(
  old: WorkspaceLessonData | undefined,
  newSentence: Sentence,
  tempId?: string
): WorkspaceLessonData | undefined {
  if (!old) return old;
  const hasTemp = tempId ? old.sentences.some((s) => s.id === tempId) : false;
  if (hasTemp && tempId) {
    return {
      ...old,
      sentences: old.sentences.map((s) => (s.id === tempId ? newSentence : s)),
    };
  }
  if (old.sentences.some((s) => s.id === newSentence.id)) {
    return old;
  }
  return {
    ...old,
    sentences: [newSentence, ...old.sentences],
  };
}

export function rollbackOptimisticSentence(
  queryClient: ReturnType<typeof useQueryClient>,
  queryKey: readonly unknown[],
  context?: OptimisticSentenceContext
) {
  if (context?.previousData !== undefined) {
    queryClient.setQueryData<WorkspaceLessonData>(queryKey, context.previousData);
    return;
  }
  if (context?.tempId) {
    queryClient.setQueryData<WorkspaceLessonData>(queryKey, (old) => {
      if (!old) return old;
      return {
        ...old,
        sentences: old.sentences.filter((s) => s.id !== context.tempId),
      };
    });
  }
}

export function useCreateSentenceMutation(lessonId: string, courseId?: string) {
  const queryClient = useQueryClient();
  const queryKey = ["workspace-lesson", lessonId, courseId] as const;

  return useMutation<
    Sentence,
    unknown,
    { text: string; timecode: number },
    OptimisticSentenceContext
  >({
    mutationFn: ({ text, timecode }) =>
      createSentenceApi(lessonId, text, timecode),
    onMutate: async ({ text, timecode }) => {
      await queryClient.cancelQueries({ queryKey });
      const previousData = queryClient.getQueryData<WorkspaceLessonData>(queryKey);
      const tempId = buildOptimisticSentenceId(previousData?.sentences);

      queryClient.setQueryData<WorkspaceLessonData>(queryKey, (old) =>
        applyOptimisticSentence(old, lessonId, text, timecode, tempId)
      );

      return { previousData, tempId };
    },
    onSuccess: (newSentence, _variables, context) => {
      queryClient.setQueryData<WorkspaceLessonData>(queryKey, (old) =>
        replaceOptimisticSentence(old, newSentence, context?.tempId)
      );
    },
    onError: (_error, _variables, context) => {
      rollbackOptimisticSentence(queryClient, queryKey, context);
    },
  });
}

export function useDeleteSentenceMutation(lessonId: string, courseId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sentenceId: string) => deleteSentenceApi(lessonId, sentenceId),
    onSuccess: (_, sentenceId) => {
      queryClient.setQueryData<WorkspaceLessonData>(
        ["workspace-lesson", lessonId, courseId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            sentences: old.sentences.filter((s) => s.id !== sentenceId),
          };
        }
      );
    },
  });
}

export function applyLessonProgressToCache(
  old: WorkspaceLessonData | undefined,
  lessonId: string,
  timecode: number,
  isCompleted?: boolean
): WorkspaceLessonData | undefined {
  if (!old) return old;
  return {
    ...old,
    lastTimecode: timecode,
    allLessons: old.allLessons.map((item) =>
      item.id === lessonId
        ? {
            ...item,
            timecode,
            ...(isCompleted !== undefined ? { isCompleted } : {}),
          }
        : item
    ),
  };
}

export function useUpdateProgressMutation(lessonId: string, courseId?: string) {
  const queryClient = useQueryClient();
  const queryKey = ["workspace-lesson", lessonId, courseId] as const;

  return useMutation({
    mutationFn: ({
      timecode,
      isCompleted,
    }: {
      timecode: number;
      isCompleted?: boolean;
    }) => updateWatchProgressApi(lessonId, courseId || "", timecode, isCompleted),
    onSuccess: (_data, variables) => {
      queryClient.setQueryData<WorkspaceLessonData>(queryKey, (old) =>
        applyLessonProgressToCache(old, lessonId, variables.timecode, variables.isCompleted)
      );
    },
  });
}
