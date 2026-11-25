"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import type { Course } from "@prisma/client";
import type { DashboardSummary, UserCourseCardData } from "../types/dashboard";

interface CoursesResponse {
  courses: UserCourseCardData[];
}

export interface AddCourseResponse {
  course: Course;
  isCached: boolean;
  alreadyEnrolled?: boolean;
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
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      if (!data.alreadyEnrolled) {
        toast.success("Course added successfully");
      }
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      toast.success("Course removed successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to remove course"));
    },
  });
}
