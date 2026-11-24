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

export function useCreateSentenceMutation(lessonId: string, courseId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ text, timecode }: { text: string; timecode: number }) =>
      createSentenceApi(lessonId, text, timecode),
    onSuccess: (newSentence) => {
      queryClient.setQueryData<WorkspaceLessonData>(
        ["workspace-lesson", lessonId, courseId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            sentences: [newSentence, ...old.sentences],
          };
        }
      );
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

export function useUpdateProgressMutation(lessonId: string, courseId?: string) {
  return useMutation({
    mutationFn: ({
      timecode,
      isCompleted,
    }: {
      timecode: number;
      isCompleted?: boolean;
    }) => updateWatchProgressApi(lessonId, courseId || "", timecode, isCompleted),
  });
}
