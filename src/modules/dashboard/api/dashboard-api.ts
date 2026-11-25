"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import type { Course, Lesson } from "@prisma/client";
import type { DashboardSummary, UserCourseCardData } from "../types/dashboard";

interface CoursesResponse {
  courses: UserCourseCardData[];
}

export interface AddCourseResponse {
  course: Course & { lessons?: Lesson[] };
  isCached: boolean;
  alreadyEnrolled?: boolean;
}

export function isSingleVideoCourse(youtubePlaylistId: string): boolean {
  return youtubePlaylistId.startsWith("video:");
}

export function getCourseToastMessage(
  action: "added" | "removed" | "duplicate",
  youtubePlaylistId: string
): string {
  const isVideo = isSingleVideoCourse(youtubePlaylistId);
  if (action === "added") {
    return isVideo ? "Video added successfully" : "Course added successfully";
  }
  if (action === "removed") {
    return isVideo ? "Video removed successfully" : "Course removed successfully";
  }
  return isVideo
    ? "This video is already in your learning list"
    : "This course is already in your learning list";
}

export function mapCourseToCardData(
  course: Course & { lessons?: Lesson[] }
): UserCourseCardData {
  const firstLesson = course.lessons?.[0] ?? null;
  return {
    id: `optimistic-${course.id}`,
    courseId: course.id,
    youtubePlaylistId: course.youtubePlaylistId,
    title: course.title,
    description: course.description,
    thumbnailUrl: course.thumbnailUrl,
    author: course.author,
    totalLessons: course.totalLessons || course.lessons?.length || 1,
    lastWatchedLesson: firstLesson
      ? {
          id: firstLesson.id,
          lessonNumber: firstLesson.lessonNumber,
          title: firstLesson.title,
          duration: firstLesson.duration,
        }
      : null,
    lastWatchedTimecode: 0,
    progressPercent: 0,
  };
}

export function applyAddedCourseToCache(
  courses: UserCourseCardData[] | undefined,
  course: Course & { lessons?: Lesson[] }
): UserCourseCardData[] {
  const newCard = mapCourseToCardData(course);
  if (!courses) return [newCard];
  if (courses.some((item) => item.courseId === newCard.courseId)) return courses;
  return [newCard, ...courses];
}

export function applyRemovedCourseToCache(
  courses: UserCourseCardData[] | undefined,
  courseId: string
): UserCourseCardData[] | undefined {
  if (!courses) return courses;
  return courses.filter((item) => item.courseId !== courseId);
}

export async function fetchCoursesApi(): Promise<UserCourseCardData[]> {
  const response = await apiClient.get<CoursesResponse>("/api/courses");
  return response.data.courses;
}

export async function addCourseApi(playlistUrl: string): Promise<AddCourseResponse> {
  const response = await apiClient.post<AddCourseResponse>("/api/courses", { playlistUrl });
  return response.data;
}

export async function deleteCourseApi(courseId: string): Promise<void> {
  await apiClient.delete(`/api/courses/${courseId}`);
}

export async function fetchDashboardSummaryApi(): Promise<DashboardSummary> {
  const response = await apiClient.get<DashboardSummary>("/api/dashboard/summary");
  return response.data;
}

export function useCoursesQuery() {
  return useQuery({
    queryKey: ["courses"],
    queryFn: fetchCoursesApi,
  });
}

export function useDashboardSummaryQuery() {
  return useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: fetchDashboardSummaryApi,
  });
}

export function useAddCourseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (url: string) => addCourseApi(url),
    onSuccess: (data) => {
      if (!data.alreadyEnrolled) {
        queryClient.setQueryData<UserCourseCardData[]>(["courses"], (old) =>
          applyAddedCourseToCache(old, data.course)
        );
        toast.success(getCourseToastMessage("added", data.course.youtubePlaylistId));
      }
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to add course"));
    },
  });
}

export function useDeleteCourseMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: string) => deleteCourseApi(courseId),
    onMutate: (courseId) => {
      const currentCourses = queryClient.getQueryData<UserCourseCardData[]>(["courses"]);
      const targetCourse = currentCourses?.find((c) => c.courseId === courseId);
      return {
        youtubePlaylistId: targetCourse?.youtubePlaylistId ?? "",
      };
    },
    onSuccess: (_data, courseId, context) => {
      queryClient.setQueryData<UserCourseCardData[]>(["courses"], (old) =>
        applyRemovedCourseToCache(old, courseId)
      );
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      toast.success(getCourseToastMessage("removed", context?.youtubePlaylistId ?? ""));
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to remove course"));
    },
  });
}
