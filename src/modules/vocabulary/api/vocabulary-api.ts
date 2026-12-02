"use client";

import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient, getApiErrorMessage, type ApiErrorPayload } from "@/lib/api-client";
import { tCurrent } from "@/modules/i18n";
import {
  VOCABULARY_BATCH_MAX_ITEMS,
  type VocabularyItem,
  type VocabularyFilter,
  type AddVocabularyInput,
  type MasteryLevel,
  type VocabularyType,
  type VocabularyBatch,
  type CreateVocabularyBatchInput,
  type UpdateVocabularyBatchInput,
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
            item.id === id
              ? {
                  ...item,
                  mastery,
                  ...(item.batchId !== null && item.mastery !== mastery
                    ? { batchId: null }
                    : {}),
                }
              : item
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
      queryClient.invalidateQueries({ queryKey: ["vocabulary-batches"] });
    },
  });
}

export async function fetchBatchesApi(
  type?: VocabularyType
): Promise<VocabularyBatch[]> {
  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  const response = await apiClient.get<{ batches: VocabularyBatch[] }>(
    `/api/vocabulary/batches${query}`
  );
  return response.data.batches;
}

export async function createBatchApi(
  input: CreateVocabularyBatchInput
): Promise<VocabularyBatch> {
  const response = await apiClient.post<{ batch?: VocabularyBatch } & VocabularyBatch>(
    "/api/vocabulary/batches",
    input
  );
  return response.data.batch || response.data;
}

export async function updateBatchApi(
  id: string,
  data: UpdateVocabularyBatchInput
): Promise<VocabularyBatch> {
  const response = await apiClient.patch<{ batch?: VocabularyBatch } & VocabularyBatch>(
    `/api/vocabulary/batches/${id}`,
    data
  );
  return response.data.batch || response.data;
}

export async function deleteBatchApi(id: string): Promise<void> {
  await apiClient.delete(`/api/vocabulary/batches/${id}`);
}

export async function assignItemToBatchApi(
  itemId: string,
  batchId: string | null
): Promise<VocabularyItem> {
  const response = await apiClient.patch<{ item?: VocabularyItem } & VocabularyItem>(
    `/api/vocabulary/${itemId}/batch`,
    { batchId }
  );
  return response.data.item || response.data;
}

export function useVocabularyBatchesQuery(type?: VocabularyType) {
  return useQuery({
    queryKey: ["vocabulary-batches", type],
    queryFn: () => fetchBatchesApi(type),
  });
}

export interface UseCreateBatchMutationOptions {
  onOptimisticCreate?: (tempId: string) => void;
  onIdResolved?: (tempId: string, realId: string) => void;
}

export function useCreateBatchMutation(options?: UseCreateBatchMutationOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateVocabularyBatchInput) => createBatchApi(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ["vocabulary-batches"] });

      const previousBatches = queryClient.getQueriesData<VocabularyBatch[]>({
        queryKey: ["vocabulary-batches"],
      });

      const tempId = `temp-batch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const now = new Date();
      const optimisticBatch: VocabularyBatch = {
        id: tempId,
        userId: "",
        type: input.type,
        mastery: input.mastery ?? "weak",
        title: input.title?.trim() || "Batch",
        itemCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      for (const [key] of previousBatches) {
        const queryType = key[1] as VocabularyType | undefined;
        if (queryType === undefined || queryType === input.type) {
          queryClient.setQueryData<VocabularyBatch[]>(key, (old) => [
            optimisticBatch,
            ...(old ?? []),
          ]);
        }
      }

      options?.onOptimisticCreate?.(tempId);

      return { previousBatches, tempId };
    },
    onSuccess: (batch, _variables, context) => {
      if (context?.tempId) {
        queryClient.setQueriesData<VocabularyBatch[]>(
          { queryKey: ["vocabulary-batches"] },
          (old) => old?.map((b) => (b.id === context.tempId ? batch : b))
        );
        options?.onIdResolved?.(context.tempId, batch.id);
      }
      toast.success(tCurrent("vocabulary.batchCreatedToast"));
    },
    onError: (error, _variables, context) => {
      if (context?.tempId) {
        queryClient.setQueriesData<VocabularyBatch[]>(
          { queryKey: ["vocabulary-batches"] },
          (old) => old?.filter((b) => b.id !== context.tempId)
        );
      } else if (context?.previousBatches) {
        for (const [key, data] of context.previousBatches) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, tCurrent("vocabulary.batchCreateFailed")));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary-batches"] });
    },
  });
}

export function useUpdateBatchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateVocabularyBatchInput }) =>
      updateBatchApi(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ["vocabulary-batches"] });
      await queryClient.cancelQueries({ queryKey: ["vocabulary"] });

      const previousBatches = queryClient.getQueriesData<VocabularyBatch[]>({
        queryKey: ["vocabulary-batches"],
      });
      const previousVocab = queryClient.getQueriesData<VocabularyItem[]>({
        queryKey: ["vocabulary"],
      });

      queryClient.setQueriesData<VocabularyBatch[]>(
        { queryKey: ["vocabulary-batches"] },
        (old) =>
          old?.map((batch) =>
            batch.id === id
              ? {
                  ...batch,
                  ...(data.title !== undefined ? { title: data.title } : {}),
                  ...(data.mastery !== undefined ? { mastery: data.mastery } : {}),
                }
              : batch
          )
      );

      if (data.mastery !== undefined) {
        const nextMastery = data.mastery;
        queryClient.setQueriesData<VocabularyItem[]>(
          { queryKey: ["vocabulary"] },
          (old) =>
            old?.map((item) =>
              item.batchId === id ? { ...item, mastery: nextMastery } : item
            )
        );
      }

      return { previousBatches, previousVocab };
    },
    onError: (error, _variables, context) => {
      if (context?.previousBatches) {
        for (const [key, data] of context.previousBatches) {
          queryClient.setQueryData(key, data);
        }
      }
      if (context?.previousVocab) {
        for (const [key, data] of context.previousVocab) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, tCurrent("vocabulary.batchUpdateFailed")));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary-batches"] });
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
  });
}

export function useDeleteBatchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteBatchApi(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["vocabulary-batches"] });
      await queryClient.cancelQueries({ queryKey: ["vocabulary"] });

      const previousBatches = queryClient.getQueriesData<VocabularyBatch[]>({
        queryKey: ["vocabulary-batches"],
      });
      const previousVocab = queryClient.getQueriesData<VocabularyItem[]>({
        queryKey: ["vocabulary"],
      });

      queryClient.setQueriesData<VocabularyBatch[]>(
        { queryKey: ["vocabulary-batches"] },
        (old) => old?.filter((batch) => batch.id !== id)
      );

      queryClient.setQueriesData<VocabularyItem[]>(
        { queryKey: ["vocabulary"] },
        (old) =>
          old?.map((item) =>
            item.batchId === id ? { ...item, batchId: null } : item
          )
      );

      return { previousBatches, previousVocab };
    },
    onSuccess: () => {
      toast.success(tCurrent("vocabulary.batchDeletedToast"));
    },
    onError: (error, _variables, context) => {
      if (context?.previousBatches) {
        for (const [key, data] of context.previousBatches) {
          queryClient.setQueryData(key, data);
        }
      }
      if (context?.previousVocab) {
        for (const [key, data] of context.previousVocab) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getApiErrorMessage(error, tCurrent("vocabulary.batchDeleteFailed")));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary-batches"] });
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
  });
}

export function useAssignItemToBatchMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, batchId }: { itemId: string; batchId: string | null }) =>
      assignItemToBatchApi(itemId, batchId),
    onMutate: async ({ itemId, batchId }) => {
      await queryClient.cancelQueries({ queryKey: ["vocabulary"] });
      await queryClient.cancelQueries({ queryKey: ["vocabulary-batches"] });

      const previousVocab = queryClient.getQueriesData<VocabularyItem[]>({
        queryKey: ["vocabulary"],
      });
      const batchQueries = queryClient.getQueriesData<VocabularyBatch[]>({
        queryKey: ["vocabulary-batches"],
      });

      const targetBatch = batchId
        ? batchQueries.flatMap(([, list]) => list ?? []).find((b) => b.id === batchId)
        : undefined;

      queryClient.setQueriesData<VocabularyItem[]>(
        { queryKey: ["vocabulary"] },
        (old) =>
          old?.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  batchId,
                  ...(targetBatch ? { mastery: targetBatch.mastery } : {}),
                }
              : item
          )
      );

      return { previousVocab };
    },
    onError: (error, _variables, context) => {
      if (context?.previousVocab) {
        for (const [key, data] of context.previousVocab) {
          queryClient.setQueryData(key, data);
        }
      }

      if (axios.isAxiosError<ApiErrorPayload>(error)) {
        if (error.response?.data?.code === "BATCH_LIMIT_EXCEEDED") {
          toast.error(
            tCurrent("vocabulary.batchLimitReached", { max: VOCABULARY_BATCH_MAX_ITEMS })
          );
          return;
        }
      }

      toast.error(getApiErrorMessage(error, tCurrent("vocabulary.batchAssignFailed")));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      queryClient.invalidateQueries({ queryKey: ["vocabulary-batches"] });
    },
  });
}
