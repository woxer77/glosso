"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { tCurrent } from "@/modules/i18n";
import type {
  CreateNoteInput,
  UpdateNoteInput,
  UserNoteItem,
} from "../types/notes";

export const NOTES_QUERY_KEY = ["notes"] as const;

export async function fetchNotesApi(): Promise<UserNoteItem[]> {
  const response = await apiClient.get<{ notes: UserNoteItem[] }>("/api/notes");
  return response.data.notes;
}

export async function createNoteApi(
  input: CreateNoteInput
): Promise<UserNoteItem> {
  const response = await apiClient.post<{ note?: UserNoteItem } & UserNoteItem>(
    "/api/notes",
    input
  );
  return response.data.note || response.data;
}

export async function updateNoteApi(
  id: string,
  input: UpdateNoteInput
): Promise<UserNoteItem> {
  const response = await apiClient.patch<{ note?: UserNoteItem } & UserNoteItem>(
    `/api/notes/${id}`,
    input
  );
  return response.data.note || response.data;
}

export async function deleteNoteApi(id: string): Promise<void> {
  await apiClient.delete(`/api/notes/${id}`);
}

function sortNotes(notes: UserNoteItem[]): UserNoteItem[] {
  return [...notes].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function useNotesQuery(enabled = true) {
  return useQuery({
    queryKey: NOTES_QUERY_KEY,
    queryFn: fetchNotesApi,
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useCreateNoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateNoteInput) => createNoteApi(input),
    onSuccess: (created) => {
      queryClient.setQueryData<UserNoteItem[]>(NOTES_QUERY_KEY, (old) =>
        sortNotes([created, ...(old ?? []).filter((n) => n.id !== created.id)])
      );
      void queryClient.invalidateQueries({ queryKey: NOTES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, tCurrent("notes.saveFailedToast")));
    },
  });
}

export function useUpdateNoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateNoteInput }) =>
      updateNoteApi(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData<UserNoteItem[]>(NOTES_QUERY_KEY, (old) =>
        sortNotes((old ?? []).map((n) => (n.id === updated.id ? updated : n)))
      );
      void queryClient.invalidateQueries({ queryKey: NOTES_QUERY_KEY });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, tCurrent("notes.saveFailedToast")));
    },
  });
}

export function useDeleteNoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteNoteApi(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: NOTES_QUERY_KEY });
      const previous = queryClient.getQueryData<UserNoteItem[]>(NOTES_QUERY_KEY);
      queryClient.setQueryData<UserNoteItem[]>(NOTES_QUERY_KEY, (old) =>
        (old ?? []).filter((n) => n.id !== id)
      );
      return { previous };
    },
    onSuccess: () => {
      toast.success(tCurrent("notes.deletedToast"));
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(NOTES_QUERY_KEY, context.previous);
      }
      toast.error(getApiErrorMessage(error, tCurrent("notes.deleteFailedToast")));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: NOTES_QUERY_KEY });
    },
  });
}
