'use client';

import { useMemo, useState } from 'react';
import { FolderPlus, Plus, Search, SearchX, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/modules/i18n';
import {
  useVocabularyQuery,
  useAddVocabularyMutation,
  useDeleteVocabularyMutation,
  useUpdateMasteryMutation,
  useVocabularyBatchesQuery,
  useCreateBatchMutation,
  useUpdateBatchMutation,
  useDeleteBatchMutation,
  useAssignItemToBatchMutation
} from '../api/vocabulary-api';
import { ExpressionCard } from './expression-card';
import { VocabularySwapButton } from './vocabulary-swap-button';
import { VocabularyBatchCard } from './vocabulary-batch-card';
import {
  UnbatchedDropZone,
  VocabularyBatchCreator
} from './vocabulary-batch-controls';
import { AddVocabularyModal } from './add-vocabulary-modal';
import { BatchQuizModal } from './batch-quiz-modal';
import { DeleteVocabularyDialog } from './delete-vocabulary-dialog';
import { VocabularyDndContext } from './dnd/vocabulary-dnd-context';
import { DroppableColumn } from './dnd/droppable-column';
import { DraggableCard } from './dnd/draggable-card';
import { groupVocabularyWithBatches } from '../lib/batch-grouping';
import {
  VOCABULARY_SWAP_STORAGE_KEYS,
  useVocabularySwapMode,
} from '../lib/swap-preference';
import type {
  MasteryLevel,
  VocabularyItem,
  VocabularyModalInitialValues
} from '../types/vocabulary';

export interface ExpressionsPanelProps {
  isAddModalOpen?: boolean;
  onAddModalOpenChange?: (open: boolean) => void;
  initialAddValues?: VocabularyModalInitialValues | null;
}

export function ExpressionsPanel({
  isAddModalOpen: controlledAddModalOpen,
  onAddModalOpenChange,
  initialAddValues
}: ExpressionsPanelProps = {}) {
  const { t } = useTranslation();
  const [activeFilter, setActiveFilter] = useState<MasteryLevel>('weak');
  const [searchQuery, setSearchQuery] = useState('');
  const [internalAddModalOpen, setInternalAddModalOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [expandedBatchIds, setExpandedBatchIds] = useState<Record<string, boolean>>({});
  const [isBatchCreatorOpen, setIsBatchCreatorOpen] = useState(false);
  const [quizBatchId, setQuizBatchId] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<VocabularyItem | null>(null);
  const [isSwapped, toggleSwap] = useVocabularySwapMode(VOCABULARY_SWAP_STORAGE_KEYS.expression);

  const handleToggleSwap = () => {
    setExpandedIds({});
    toggleSwap();
  };

  const isAddModalOpen = controlledAddModalOpen ?? internalAddModalOpen;
  const setIsAddModalOpen = (open: boolean) => {
    if (controlledAddModalOpen === undefined) {
      setInternalAddModalOpen(open);
    }
    onAddModalOpenChange?.(open);
  };

  const { data: items = [], isLoading, error } = useVocabularyQuery({ type: 'expression' });
  const { data: batches = [] } = useVocabularyBatchesQuery('expression');
  const addMutation = useAddVocabularyMutation();
  const deleteMutation = useDeleteVocabularyMutation();
  const updateMasteryMutation = useUpdateMasteryMutation();
  const createBatchMutation = useCreateBatchMutation();
  const updateBatchMutation = useUpdateBatchMutation();
  const deleteBatchMutation = useDeleteBatchMutation();
  const assignItemToBatchMutation = useAssignItemToBatchMutation();

  const handleUpdateMastery = (id: string, mastery: MasteryLevel) => {
    updateMasteryMutation.mutate({ id, mastery });
  };

  const handleConfirmDelete = () => {
    if (!itemToDelete) return;
    deleteMutation.mutate(itemToDelete.id, {
      onSuccess: () => setItemToDelete(null)
    });
  };

  const { counts, filteredBatches, filteredUnbatchedItems, hasVisibleContent } = useMemo(
    () => groupVocabularyWithBatches(items, batches, activeFilter, searchQuery),
    [items, batches, activeFilter, searchQuery]
  );

  const quizBatch = useMemo(
    () => batches.find((b) => b.id === quizBatchId) ?? null,
    [batches, quizBatchId]
  );
  const quizItems = useMemo(
    () => (quizBatchId ? items.filter((item) => item.batchId === quizBatchId) : []),
    [items, quizBatchId]
  );

  const toggleExpand = (id: string, defaultOpen = false) => {
    setExpandedIds(prev => ({
      ...prev,
      [id]: prev[id] !== undefined ? !prev[id] : !defaultOpen
    }));
  };

  const toggleBatchExpand = (batchId: string) => {
    setExpandedBatchIds(prev => ({
      ...prev,
      [batchId]: !prev[batchId]
    }));
  };

  const handleCreateBatch = async (title: string) => {
    const created = await createBatchMutation.mutateAsync({
      type: 'expression',
      mastery: activeFilter,
      title
    });
    setExpandedBatchIds(prev => ({ ...prev, [created.id]: true }));
    setIsBatchCreatorOpen(false);
  };

  const handleUpdateBatchMastery = (batchId: string, mastery: MasteryLevel) => {
    updateBatchMutation.mutate({ id: batchId, data: { mastery } });
  };

  const handleAssignItemToBatch = (itemId: string, batchId: string | null) => {
    assignItemToBatchMutation.mutate({ itemId, batchId });
    if (batchId) {
      setExpandedBatchIds(prev => ({ ...prev, [batchId]: true }));
    }
  };

  const handleAddExpression = async (data: {
    type?: 'word' | 'expression';
    text: string;
    translation?: string;
    contextSentence?: string;
    cefr?: string;
    mastery?: MasteryLevel;
  }) => {
    const createdItem = await addMutation.mutateAsync({
      text: data.text,
      type: data.type ?? 'expression',
      translation: data.translation,
      contextSentence: data.contextSentence,
      ...(data.cefr ? { cefr: data.cefr } : {}),
      ...(data.mastery ? { mastery: data.mastery } : {})
    });
    // Align active filter with newly added item stage for immediate visibility
    setActiveFilter(data.mastery ?? createdItem.mastery ?? 'weak');
    setIsAddModalOpen(false);
  };

  return (
    <aside
      id="expressions-panel"
      className="w-full h-full flex flex-col bg-surface border-r border-border overflow-hidden select-none md:select-auto"
      aria-label={t('vocabulary.expressionsAria')}
    >
      <VocabularyDndContext
        id="expressions-dnd-context"
        onUpdateMastery={handleUpdateMastery}
        onAssignItemToBatch={handleAssignItemToBatch}
        onUpdateBatchMastery={handleUpdateBatchMastery}
        items={items}
        batches={batches}
      >
        <div className="hidden xl:block p-3.5 border-b border-border shrink-0 bg-surface">
          <div className="w-full max-w-3xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-heading font-bold text-sm text-text">
                {t('vocabulary.expressions')}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <VocabularySwapButton
                id="expressions-swap-order-btn"
                isSwapped={isSwapped}
                onToggle={handleToggleSwap}
              />
              <button
                type="button"
                id="create-expression-batch-btn"
                onClick={() => setIsBatchCreatorOpen(prev => !prev)}
                className="px-2.5 py-1.5 rounded-lg border border-border hover:border-brand/50 bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                title={t('vocabulary.createBatch')}
                aria-label={t('vocabulary.createBatch')}
              >
                <FolderPlus className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                <span>{t('vocabulary.createBatch')}</span>
              </button>
              <button
                type="button"
                id="add-expression-btn"
                onClick={() => setIsAddModalOpen(true)}
                className="px-3 py-1.5 rounded-lg border border-border hover:border-brand/50 bg-surface hover:bg-surface-hover text-text text-xs font-semibold transition-colors cursor-pointer"
                title={t('vocabulary.addExpressionTitle')}
              >
                {t('vocabulary.add')}
              </button>
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 xl:p-3 border-b border-border bg-surface shrink-0">
          <div className="w-full max-w-3xl mx-auto flex flex-col-reverse xl:flex-col items-stretch justify-between gap-3 xl:gap-2.5">
            <div
              className="grid grid-cols-3 gap-1.5 xl:gap-1 p-1 xl:p-0.5 rounded-xl xl:rounded-lg bg-surface-subtle border border-border text-xs font-medium w-full min-w-0"
              id="expression-filter-tabs"
            >
              <DroppableColumn
                id="expr-tab-weak"
                level="weak"
                className="w-full"
                activeClassName="ring-2 ring-status-weak/80 bg-status-weak/20 rounded-md scale-[1.03]"
              >
                <button
                  type="button"
                  data-filter="weak"
                  onClick={() => setActiveFilter('weak')}
                  className={cn(
                    'expr-filter-tab group w-full xl:min-h-0 py-3 px-2.5 xl:py-1.5 xl:px-1 rounded-lg xl:rounded-md text-center text-sm xl:text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 xl:gap-1 min-w-0',
                    activeFilter === 'weak'
                      ? 'bg-status-weak/15 text-status-weak hover:bg-status-weak/25 active'
                      : 'text-text-muted hover:text-text hover:bg-surface-hover'
                  )}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-status-weak shrink-0" />
                  <span className="truncate">{t('vocabulary.weak')}</span>
                  <span
                    className={cn(
                      'text-xs shrink-0',
                      activeFilter === 'weak'
                        ? 'font-semibold'
                        : 'text-text-dim group-hover:text-text-muted transition-colors'
                    )}
                  >
                    ({counts.weak})
                  </span>
                </button>
              </DroppableColumn>

              <DroppableColumn
                id="expr-tab-medium"
                level="medium"
                className="w-full"
                activeClassName="ring-2 ring-status-medium/80 bg-status-medium/20 rounded-md scale-[1.03]"
              >
                <button
                  type="button"
                  data-filter="medium"
                  onClick={() => setActiveFilter('medium')}
                  className={cn(
                    'expr-filter-tab group w-full xl:min-h-0 py-3 px-2.5 xl:py-1.5 xl:px-1 rounded-lg xl:rounded-md text-center text-sm xl:text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 xl:gap-1 min-w-0',
                    activeFilter === 'medium'
                      ? 'bg-status-medium/15 text-status-medium hover:bg-status-medium/25 active'
                      : 'text-text-muted hover:text-text hover:bg-surface-hover'
                  )}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-status-medium shrink-0" />
                  <span className="truncate">{t('vocabulary.medium')}</span>
                  <span
                    className={cn(
                      'text-xs shrink-0',
                      activeFilter === 'medium'
                        ? 'font-semibold'
                        : 'text-text-dim group-hover:text-text-muted transition-colors'
                    )}
                  >
                    ({counts.medium})
                  </span>
                </button>
              </DroppableColumn>

              <DroppableColumn
                id="expr-tab-strong"
                level="strong"
                className="w-full"
                activeClassName="ring-2 ring-status-strong/80 bg-status-strong/20 rounded-md scale-[1.03]"
              >
                <button
                  type="button"
                  data-filter="strong"
                  onClick={() => setActiveFilter('strong')}
                  className={cn(
                    'expr-filter-tab group w-full xl:min-h-0 py-3 px-2.5 xl:py-1.5 xl:px-1 rounded-lg xl:rounded-md text-center text-sm xl:text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 xl:gap-1 min-w-0',
                    activeFilter === 'strong'
                      ? 'bg-status-strong/15 text-status-strong hover:bg-status-strong/25 active'
                      : 'text-text-muted hover:text-text hover:bg-surface-hover'
                  )}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-status-strong shrink-0" />
                  <span className="truncate">{t('vocabulary.strong')}</span>
                  <span
                    className={cn(
                      'text-xs shrink-0',
                      activeFilter === 'strong'
                        ? 'font-semibold'
                        : 'text-text-dim group-hover:text-text-muted transition-colors'
                    )}
                  >
                    ({counts.strong})
                  </span>
                </button>
              </DroppableColumn>
            </div>

            <div className="flex items-stretch gap-2.5 xl:block">
              <div className="relative flex-1 min-w-0 xl:w-full shrink-0">
                <Search className="w-4 h-4 xl:w-3.5 xl:h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-text-dim pointer-events-none" />
                <input
                  type="text"
                  id="expression-search-input"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={t('vocabulary.searchExpressionsPlaceholder')}
                  className="w-full h-10 xl:h-auto pl-9 xl:pl-8 pr-8 xl:pr-7 py-2 xl:py-1.5 rounded-xl xl:rounded-lg border border-border bg-bg text-text text-sm xl:text-xs placeholder:text-text-dim focus:outline-none focus:border-brand transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    id="expression-search-clear"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-dim hover:text-text cursor-pointer"
                    aria-label={t('vocabulary.clearSearch')}
                  >
                    <X className="w-3.5 h-3.5 xl:w-3 xl:h-3" />
                  </button>
                )}
              </div>
              <VocabularySwapButton
                id="expressions-swap-order-mobile-btn"
                isSwapped={isSwapped}
                onToggle={handleToggleSwap}
                variant="mobile"
              />
              <button
                type="button"
                id="create-expression-batch-mobile-btn"
                onClick={() => setIsBatchCreatorOpen(prev => !prev)}
                className="xl:hidden shrink-0 min-h-10 px-3 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title={t('vocabulary.createBatch')}
                aria-label={t('vocabulary.createBatch')}
              >
                <FolderPlus className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                id="add-expression-mobile-btn"
                onClick={() => setIsAddModalOpen(true)}
                className="xl:hidden shrink-0 min-h-10 px-4 py-2 rounded-xl bg-brand hover:bg-brand/90 text-brand-fg text-sm font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-all enabled:active:scale-[0.98] cursor-pointer"
                title={t('vocabulary.addExpressionTitle')}
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{t('vocabulary.add')}</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-5 xl:p-3 bg-bg"
          id="expressions-scroll-container"
        >
          <div className="w-full max-w-3xl mx-auto space-y-3.5">
            {isLoading && (
              <div
                id="expressions-loading-skeleton"
                className="space-y-3.5"
                aria-busy="true"
                aria-label={t('vocabulary.loadingExpressions')}
              >
                {[0, 1, 2, 3].map(idx => (
                  <div
                    key={idx}
                    className="rounded-xl border border-border/80 bg-surface p-3 space-y-2.5 animate-pulse"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="w-5 h-5 rounded bg-surface-subtle shrink-0 inline-block" />
                        <span
                          className={cn(
                            'h-5 rounded bg-surface-subtle inline-block',
                            idx % 2 === 0 ? 'w-36' : 'w-44'
                          )}
                        />
                        <span className="w-7 h-5 rounded bg-surface-subtle shrink-0 inline-block" />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="w-5 h-5 rounded bg-surface-subtle inline-block" />
                        <span className="w-5 h-5 rounded bg-surface-subtle inline-block" />
                      </div>
                    </div>
                    {idx === 0 && (
                      <div className="pt-2.5 border-t border-border/40 space-y-2">
                        <div className="flex gap-1.5">
                          <span className="h-5 w-24 rounded-md bg-surface-subtle inline-block" />
                          <span className="h-5 w-16 rounded-md bg-surface-subtle inline-block" />
                        </div>
                        <div className="h-10 w-full rounded-lg bg-surface-subtle/70" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {error && !isLoading && (
              <div className="p-3 rounded-xl border border-status-weak/40 bg-status-weak/10 text-status-weak text-xs text-center">
                {t('vocabulary.failedLoadExpressions')}
              </div>
            )}

            {!isLoading && !error && isBatchCreatorOpen && (
              <VocabularyBatchCreator
                inputId="expression-batch-title-input"
                onCreate={handleCreateBatch}
                onCancel={() => setIsBatchCreatorOpen(false)}
                isCreating={createBatchMutation.isPending}
              />
            )}

            {!isLoading && !error && filteredBatches.length > 0 && (
              <div className="space-y-3.5" id="expressions-batches-list">
                {filteredBatches.map(({ batch, items: batchItems }) => (
                  <VocabularyBatchCard
                    key={batch.id}
                    batch={batch}
                    items={batchItems}
                    isExpanded={Boolean(expandedBatchIds[batch.id])}
                    onToggleExpand={() => toggleBatchExpand(batch.id)}
                    onDelete={batchId => deleteBatchMutation.mutate(batchId)}
                    onStartQuiz={() => setQuizBatchId(batch.id)}
                    isDeleting={
                      deleteBatchMutation.isPending && deleteBatchMutation.variables === batch.id
                    }
                    renderItem={item => {
                      const isCardOpen = Boolean(expandedIds[item.id]);
                      return (
                        <DraggableCard key={item.id} item={item}>
                          {dragHandleProps => (
                            <ExpressionCard
                              item={item}
                              isExpanded={isCardOpen}
                              isSwapped={isSwapped}
                              onToggleExpand={() => toggleExpand(item.id, false)}
                              onDelete={() => setItemToDelete(item)}
                              isDeleting={
                                deleteMutation.isPending && deleteMutation.variables === item.id
                              }
                              dragHandleProps={dragHandleProps}
                            />
                          )}
                        </DraggableCard>
                      );
                    }}
                  />
                ))}
              </div>
            )}

            {!isLoading && !error && (hasVisibleContent || items.some(i => i.batchId)) && (
              <UnbatchedDropZone id="expressions-unbatched-drop">
                {filteredUnbatchedItems.length > 0 && (
                  <div className="space-y-3.5" id="expressions-list">
                    {filteredUnbatchedItems.map((item, index) => {
                      const isDefaultFirst =
                        !isSwapped &&
                        filteredBatches.length === 0 &&
                        index === 0 &&
                        expandedIds[item.id] === undefined;
                      const isCardOpen = expandedIds[item.id] ?? isDefaultFirst;

                      return (
                        <DraggableCard key={item.id} item={item}>
                          {dragHandleProps => (
                            <ExpressionCard
                              item={item}
                              isExpanded={isCardOpen}
                              isSwapped={isSwapped}
                              onToggleExpand={() => toggleExpand(item.id, isDefaultFirst)}
                              onDelete={() => setItemToDelete(item)}
                              isDeleting={
                                deleteMutation.isPending && deleteMutation.variables === item.id
                              }
                              dragHandleProps={dragHandleProps}
                            />
                          )}
                        </DraggableCard>
                      );
                    })}
                  </div>
                )}
              </UnbatchedDropZone>
            )}

            {!isLoading && !error && !hasVisibleContent && !isBatchCreatorOpen && (
              <div id="expressions-empty" className="text-center py-10 px-4">
                <div className="w-10 h-10 rounded-full bg-surface-subtle mx-auto flex items-center justify-center text-text-dim mb-2">
                  <SearchX className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-text">
                  {t('vocabulary.noExpressionsFound')}
                </p>
                <p className="text-xs text-text-dim mt-0.5">{t('vocabulary.noExpressionsHint')}</p>
              </div>
            )}
          </div>
        </div>
      </VocabularyDndContext>

      <AddVocabularyModal
        isOpen={isAddModalOpen}
        type="expression"
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddExpression}
        isSubmitting={addMutation.isPending}
        initialValues={initialAddValues}
      />

      <DeleteVocabularyDialog
        isOpen={Boolean(itemToDelete)}
        item={itemToDelete}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setItemToDelete(null);
          }
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={deleteMutation.isPending}
      />

      <BatchQuizModal
        isOpen={Boolean(quizBatch)}
        batch={quizBatch}
        items={quizItems}
        onClose={() => setQuizBatchId(null)}
      />
    </aside>
  );
}
