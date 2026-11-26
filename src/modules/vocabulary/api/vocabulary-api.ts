"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
import { tCurrent } from "@/modules/i18n";
import type {
  VocabularyItem,
  VocabularyFilter,
  AddVocabularyInput,
  MasteryLevel,
} from "../types/vocabulary";

export async function fetchVocabularyApi(
  filter?: VocabularyFilter
): Promise<VocabularyItem[]> {
  const params = new URLSearchParams();
  if (filter?.type) params.set("type", filter.type);
  if (filter?.mastery) params.set("mastery", filter.mastery);
  if (filter?.search) params.set("search", filter.search);

  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await apiClient.get<{ items: VocabularyItem[] }>(
    `/api/vocabulary${query}`
  );
  return response.data.items;
}

export async function addVocabularyApi(
  input: AddVocabularyInput
): Promise<VocabularyItem> {
  const response = await apiClient.post<{ item?: VocabularyItem } & VocabularyItem>(
    "/api/vocabulary",
    input
  );
  return response.data.item || response.data;
}

export async function updateMasteryApi(
  id: string,
  mastery: MasteryLevel
): Promise<VocabularyItem> {
  const response = await apiClient.patch<{ item?: VocabularyItem } & VocabularyItem>(
    `/api/vocabulary/${id}/mastery`,
    { mastery }
  );
  return response.data.item || response.data;
}

export async function deleteVocabularyApi(id: string): Promise<void> {
  await apiClient.delete(`/api/vocabulary/${id}`);
}

export function useVocabularyQuery(filter?: VocabularyFilter) {
  return useQuery({
    queryKey: ["vocabulary", filter],
    queryFn: () => fetchVocabularyApi(filter),
  });
}

export function useAddVocabularyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: AddVocabularyInput) => addVocabularyApi(input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      toast.success(
        tCurrent(
          data.type === "expression"
            ? "vocabulary.toastExpressionAdded"
            : "vocabulary.toastWordAdded",
          { text: data.text }
        )
      );
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, tCurrent("vocabulary.toastSaveFailed")));
    },
  });
}

export function useDeleteVocabularyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteVocabularyApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      toast.success(tCurrent("vocabulary.toastRemoved"));
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, tCurrent("vocabulary.toastRemoveFailed")));
    },
  });
}

export function useUpdateMasteryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, mastery }: { id: string; mastery: MasteryLevel }) =>
      updateMasteryApi(id, mastery),
    onMutate: async ({ id, mastery }) => {
      // Cancel outgoing queries to prevent overwriting optimistic state
      await queryClient.cancelQueries({ queryKey: ["vocabulary"] });

      // Snapshot previous cache across all vocabulary queries
      const previousQueries = queryClient.getQueriesData<VocabularyItem[]>({
        queryKey: ["vocabulary"],
      });

      // Optimistically update query caches
      queryClient.setQueriesData<VocabularyItem[]>(
        { queryKey: ["vocabulary"] },
        (old) => {
          if (!old) return old;
          return old.map((item) =>
            item.id === id ? { ...item, mastery } : item
          );
        }
      );

      return { previousQueries };
    },
    onError: (error, variables, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, tCurrent("vocabulary.toastMasteryFailed")));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
  });
}
