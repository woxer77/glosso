"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, getApiErrorMessage } from "@/lib/api-client";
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
  input: AddVocabularyInput & { mastery?: MasteryLevel }
): Promise<VocabularyItem> {
  const { mastery, ...postPayload } = input;
  const response = await apiClient.post<{ item?: VocabularyItem } & VocabularyItem>(
    "/api/vocabulary",
    postPayload
  );
  const createdItem = response.data.item || response.data;

  // Elevate proficiency stage when user specifies non-weak level during manual entry
  if (mastery && mastery !== "weak" && createdItem?.id) {
    return updateMasteryApi(createdItem.id, mastery);
  }

  return createdItem;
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
    mutationFn: (input: AddVocabularyInput & { mastery?: MasteryLevel }) =>
      addVocabularyApi(input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      const label = data.type === "expression" ? "Expression" : "Word";
      toast.success(`${label} "${data.text}" added successfully`);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to save vocabulary item"));
    },
  });
}

export function useDeleteVocabularyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteVocabularyApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      toast.success("Vocabulary item removed");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to remove vocabulary item"));
    },
  });
}

export function useUpdateMasteryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, mastery }: { id: string; mastery: MasteryLevel }) =>
      updateMasteryApi(id, mastery),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      toast.success("Mastery level updated");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to update mastery"));
    },
  });
}
