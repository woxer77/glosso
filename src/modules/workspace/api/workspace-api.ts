"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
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
