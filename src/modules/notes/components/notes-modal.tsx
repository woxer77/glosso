"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { formatDistanceToNow } from "date-fns";
import { de, enUS, es, fr, ru, uk } from "date-fns/locale";
import type { Locale } from "date-fns";
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation, type InterfaceLanguageCode } from "@/modules/i18n";
import { useTranslateStore } from "@/modules/translate";
import {
  useCreateNoteMutation,
  useDeleteNoteMutation,
  useNotesQuery,
  useUpdateNoteMutation,
} from "../api/notes-api";
import { useNotesStore } from "../store/notes-store";
import {
  NOTE_CONTENT_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
  type UserNoteItem,
} from "../types/notes";

const DATE_FNS_LOCALES: Record<InterfaceLanguageCode, Locale> = {
  en: enUS,
  ru,
  uk,
  es,
  de,
  fr,
};

const AUTOSAVE_DELAY_MS = 700;

export function isNotesHotkey(e: {
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  code: string;
}): boolean {
  const isAltN =
    !e.ctrlKey && !e.metaKey && e.altKey && !e.shiftKey && e.code === "KeyN";
  const isCtrlAltN =
    (e.ctrlKey || e.metaKey) && e.altKey && !e.shiftKey && e.code === "KeyN";
  return isAltN || isCtrlAltN;
}

interface EditorSnapshot {
  noteId: string | null;
  title: string;
  content: string;
  isPinned: boolean;
}

export function NotesModal({
  defaultOpen = false,
}: { defaultOpen?: boolean } = {}) {
  const {
    isOpen,
    selectedNoteId,
    isCreatingNew,
    close,
    toggle,
    selectNote,
    startNewNote,
  } = useNotesStore();
  const { locale, t } = useTranslation();

  const effectiveOpen = isOpen || defaultOpen;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobilePane, setMobilePane] = useState<"list" | "editor">("list");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftPinned, setDraftPinned] = useState(false);
  const [snapshot, setSnapshot] = useState<EditorSnapshot>({
    noteId: null,
    title: "",
    content: "",
    isPinned: false,
  });

  const {
    data: notes = [],
    isLoading,
    isError,
  } = useNotesQuery(effectiveOpen);
  const createNoteMutation = useCreateNoteMutation();
  const updateNoteMutation = useUpdateNoteMutation();
  const deleteNoteMutation = useDeleteNoteMutation();

  useEffect(() => {
    setMounted(true);
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, []);

  // Global hotkey: Alt+N / Ctrl+Alt+N (Cmd+Alt+N on macOS)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isNotesHotkey(e)) {
        e.preventDefault();
        toggle();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggle]);

  const translateIsOpen = useTranslateStore((s) => s.isOpen);
  useEffect(() => {
    if (translateIsOpen && isOpen) {
      const dialog = dialogRef.current;
      if (dialog?.open) {
        dialog.close();
      } else {
        close();
      }
    }
  }, [translateIsOpen, isOpen, close]);

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return notes;
    return notes.filter(
      (note) =>
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query)
    );
  }, [notes, searchQuery]);

  // Auto-select first note when opening with existing notes and none selected
  useEffect(() => {
    if (!effectiveOpen || isLoading || isCreatingNew) return;
    if (notes.length > 0) {
      const stillExists =
        selectedNoteId && notes.some((n) => n.id === selectedNoteId);
      if (!stillExists) {
        selectNote(notes[0].id);
      }
    } else if (selectedNoteId !== null) {
      selectNote(null);
    }
  }, [
    effectiveOpen,
    isLoading,
    isCreatingNew,
    notes,
    selectedNoteId,
    selectNote,
  ]);

  const activeNote: UserNoteItem | null = useMemo(() => {
    if (isCreatingNew || !selectedNoteId) return null;
    return notes.find((n) => n.id === selectedNoteId) ?? null;
  }, [isCreatingNew, selectedNoteId, notes]);

  // Sync draft state when switching notes or entering "new note" mode
  useEffect(() => {
    setConfirmingDelete(false);
    setSaveStatus("idle");

    if (isCreatingNew) {
      setDraftTitle("");
      setDraftContent("");
      setDraftPinned(false);
      setSnapshot({
        noteId: null,
        title: "",
        content: "",
        isPinned: false,
      });
      return;
    }

    if (activeNote) {
      setDraftTitle(activeNote.title);
      setDraftContent(activeNote.content);
      setDraftPinned(activeNote.isPinned);
      setSnapshot({
        noteId: activeNote.id,
        title: activeNote.title,
        content: activeNote.content,
        isPinned: activeNote.isPinned,
      });
    } else {
      setDraftTitle("");
      setDraftContent("");
      setDraftPinned(false);
      setSnapshot({
        noteId: null,
        title: "",
        content: "",
        isPinned: false,
      });
    }
  }, [activeNote?.id, isCreatingNew]);

  const isEditorVisible = isCreatingNew || Boolean(activeNote);

  const isDirty =
    isEditorVisible &&
    (draftTitle !== snapshot.title ||
      draftContent !== snapshot.content ||
      draftPinned !== snapshot.isPinned);

  const hasPersistableContent =
    draftTitle.trim().length > 0 || draftContent.trim().length > 0;

  const latestRef = useRef({
    isCreatingNew,
    activeNoteId: activeNote?.id ?? null,
    draftTitle,
    draftContent,
    draftPinned,
    snapshot,
    isDirty,
    hasPersistableContent,
  });

  latestRef.current = {
    isCreatingNew,
    activeNoteId: activeNote?.id ?? null,
    draftTitle,
    draftContent,
    draftPinned,
    snapshot,
    isDirty,
    hasPersistableContent,
  };

  const persistCurrentDraft = useCallback(async () => {
    const state = latestRef.current;
    if (!state.isDirty || !state.hasPersistableContent || isSavingRef.current) {
      return;
    }

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    const payloadTitle = state.draftTitle;
    const payloadContent = state.draftContent;
    const payloadPinned = state.draftPinned;

    isSavingRef.current = true;
    setSaveStatus("saving");

    try {
      if (state.isCreatingNew || !state.activeNoteId) {
        const created = await createNoteMutation.mutateAsync({
          title: payloadTitle,
          content: payloadContent,
          isPinned: payloadPinned,
        });
        setSnapshot({
          noteId: created.id,
          title: created.title,
          content: created.content,
          isPinned: created.isPinned,
        });
        selectNote(created.id);
        setSaveStatus("saved");
      } else {
        const updated = await updateNoteMutation.mutateAsync({
          id: state.activeNoteId,
          data: {
            title: payloadTitle,
            content: payloadContent,
            isPinned: payloadPinned,
          },
        });
        setSnapshot({
          noteId: updated.id,
          title: updated.title,
          content: updated.content,
          isPinned: updated.isPinned,
        });
        setSaveStatus("saved");
      }
    } catch {
      setSaveStatus("error");
    } finally {
      isSavingRef.current = false;
    }
  }, [createNoteMutation, selectNote, updateNoteMutation]);

  // Debounced auto-save while editing
  useEffect(() => {
    if (!effectiveOpen || !isDirty || !hasPersistableContent) {
      return;
    }

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = setTimeout(() => {
      void persistCurrentDraft();
    }, AUTOSAVE_DELAY_MS);

    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
    };
  }, [
    effectiveOpen,
    isDirty,
    hasPersistableContent,
    draftTitle,
    draftContent,
    draftPinned,
    persistCurrentDraft,
  ]);

  // Native <dialog> modal lifecycle & light-dismiss fallback
  useEffect(() => {
    if (!effectiveOpen || !mounted) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const isOutside = (event: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      const handlePointerDown = (event: PointerEvent) => {
        pressedOutside = isOutside(event);
      };
      const handlePointerUp = (event: PointerEvent) => {
        if (pressedOutside && isOutside(event)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
      return () => {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      };
    }
  }, [effectiveOpen, mounted]);

  const requestClose = useCallback(() => {
    if (latestRef.current.isDirty && latestRef.current.hasPersistableContent) {
      void persistCurrentDraft();
    }
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
      return;
    }
    close();
  }, [close, persistCurrentDraft]);

  const handleNativeClose = () => {
    if (latestRef.current.isDirty && latestRef.current.hasPersistableContent) {
      void persistCurrentDraft();
    }
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    setConfirmingDelete(false);
    setMobilePane("list");
    close();
  };

  const handleSelectNote = async (noteId: string) => {
    if (noteId === selectedNoteId && !isCreatingNew) {
      setMobilePane("editor");
      return;
    }
    if (latestRef.current.isDirty && latestRef.current.hasPersistableContent) {
      await persistCurrentDraft();
    }
    selectNote(noteId);
    setMobilePane("editor");
  };

  const handleStartNewNote = async () => {
    if (latestRef.current.isDirty && latestRef.current.hasPersistableContent) {
      await persistCurrentDraft();
    }
    startNewNote();
    setMobilePane("editor");
    requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
  };

  const handleTogglePin = async () => {
    const nextPinned = !draftPinned;
    setDraftPinned(nextPinned);

    if (activeNote && !isCreatingNew) {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      try {
        const updated = await updateNoteMutation.mutateAsync({
          id: activeNote.id,
          data: {
            title: draftTitle,
            content: draftContent,
            isPinned: nextPinned,
          },
        });
        setSnapshot({
          noteId: updated.id,
          title: updated.title,
          content: updated.content,
          isPinned: updated.isPinned,
        });
        setSaveStatus("saved");
      } catch {
        setDraftPinned(!nextPinned);
        setSaveStatus("error");
      }
    }
  };

  const handleCopy = async () => {
    const parts = [draftTitle.trim(), draftContent.trim()].filter(Boolean);
    if (parts.length === 0) return;

    try {
      await navigator.clipboard.writeText(parts.join("\n\n"));
      setIsCopied(true);
      toast.success(t("notes.copiedToast"));
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error(t("notes.copyFailedToast"));
    }
  };

  const handleConfirmDelete = async () => {
    if (isCreatingNew || !activeNote) {
      setConfirmingDelete(false);
      setDraftTitle("");
      setDraftContent("");
      setDraftPinned(false);
      if (notes.length > 0) {
        selectNote(notes[0].id);
      } else {
        selectNote(null);
        setMobilePane("list");
      }
      return;
    }

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    const deletingId = activeNote.id;
    try {
      await deleteNoteMutation.mutateAsync(deletingId);
      setConfirmingDelete(false);
      const remaining = notes.filter((n) => n.id !== deletingId);
      if (remaining.length > 0) {
        selectNote(remaining[0].id);
      } else {
        selectNote(null);
        setMobilePane("list");
      }
    } catch {
      // Error toast is shown by mutation onError
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      void persistCurrentDraft();
    }
  };

  const formatUpdatedAt = (value: Date | string) => {
    try {
      return formatDistanceToNow(new Date(value), {
        addSuffix: true,
        locale: DATE_FNS_LOCALES[locale] ?? enUS,
      });
    } catch {
      return "";
    }
  };

  if (!effectiveOpen) {
    return null;
  }

  const modalContent = (
    <dialog
      ref={dialogRef}
      id="notes-modal"
      aria-labelledby="notes-modal-title"
      onClose={handleNativeClose}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto w-[calc(100%-1.25rem)] max-w-4xl max-h-[90dvh] open:flex open:flex-col rounded-2xl border border-border/80 bg-surface text-text p-0 shadow-2xl ring-1 ring-white/5 overflow-hidden overscroll-contain backdrop:bg-black/65 backdrop:backdrop-blur-xs backdrop:overflow-hidden backdrop:overscroll-contain animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Modal Header */}
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border flex items-center justify-between gap-3 bg-surface-subtle/30 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-brand/15 border border-brand/25 text-brand flex items-center justify-center shrink-0">
            <StickyNote className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <h1
              id="notes-modal-title"
              className="font-heading font-bold text-base sm:text-lg text-text tracking-tight truncate"
            >
              {t("notes.title")}
            </h1>
            {notes.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-surface-subtle border border-border text-text-muted shrink-0">
                {notes.length}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            id="btn-new-note"
            size="sm"
            onClick={() => void handleStartNewNote()}
            leftIcon={<Plus className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            <span className="hidden xs:inline sm:inline">
              {t("notes.newNote")}
            </span>
          </Button>
          <Button
            type="button"
            id="close-notes-modal-btn"
            variant="outline"
            size="icon"
            onClick={requestClose}
            aria-label={t("notes.closeAria")}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row h-[540px] max-h-[calc(90dvh-4.5rem)]">
        {/* Left Sidebar: Search & Notes List */}
        <aside
          aria-label={t("notes.title")}
          className={cn(
            "w-full md:w-72 lg:w-80 md:border-r border-border flex-col min-h-0 bg-surface-subtle/20 shrink-0",
            mobilePane === "list" ? "flex flex-1 md:flex-initial" : "hidden md:flex"
          )}
        >
          <div className="p-3 border-b border-border/70 shrink-0">
            <label htmlFor="notes-search-input" className="sr-only">
              {t("notes.searchPlaceholder")}
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-3.5 h-3.5 text-text-dim absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="notes-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("notes.searchPlaceholder")}
                className="w-full h-9 pl-8 pr-8 rounded-lg border border-border bg-bg text-text text-xs placeholder:text-text-dim focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand/40 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t("notes.clearSearch")}
                  className="absolute right-2 w-6 h-6 rounded flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-hover cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {isLoading ? (
              <div className="p-2 space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-border/60 p-3 bg-surface/60 animate-pulse space-y-2"
                  >
                    <div className="h-3.5 bg-surface-subtle rounded w-2/3" />
                    <div className="h-2.5 bg-surface-subtle rounded w-full" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <p className="text-xs text-status-weak text-center py-8 px-3">
                {t("notes.loadFailed")}
              </p>
            ) : filteredNotes.length === 0 ? (
              <div className="text-center py-10 px-4 flex flex-col items-center gap-2">
                <StickyNote
                  className="w-6 h-6 text-text-dim"
                  aria-hidden="true"
                />
                <p className="text-xs font-medium text-text-muted">
                  {searchQuery.trim()
                    ? t("notes.emptySearch")
                    : t("notes.emptyTitle")}
                </p>
              </div>
            ) : (
              <ul className="space-y-1">
                {filteredNotes.map((note) => {
                  const isActive = !isCreatingNew && activeNote?.id === note.id;
                  const displayTitle =
                    note.title.trim() || t("notes.untitled");
                  const preview = note.content.trim().replace(/\s+/g, " ");

                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        onClick={() => void handleSelectNote(note.id)}
                        className={cn(
                          "w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-1",
                          isActive
                            ? "bg-brand/10 border-brand/40 shadow-2xs"
                            : "bg-transparent border-transparent hover:bg-surface-hover hover:border-border/70"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <span className="font-heading font-semibold text-xs text-text truncate">
                            {displayTitle}
                          </span>
                          {note.isPinned && (
                            <Pin
                              className="w-3 h-3 text-brand shrink-0 fill-brand/30"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        {preview && (
                          <p className="text-[11px] text-text-muted truncate">
                            {preview}
                          </p>
                        )}
                        <span className="text-[10px] font-mono text-text-dim">
                          {formatUpdatedAt(note.updatedAt)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Right Pane: Note Editor */}
        <section
          aria-label={t("notes.contentAria")}
          onKeyDown={handleEditorKeyDown}
          className={cn(
            "flex-1 min-w-0 min-h-0 flex-col bg-surface",
            mobilePane === "editor" ? "flex" : "hidden md:flex"
          )}
        >
          {!isEditorVisible ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-brand/10 border border-brand/25 text-brand flex items-center justify-center">
                <StickyNote className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-xs">
                <h2 className="font-heading font-bold text-sm sm:text-base text-text">
                  {t("notes.emptyTitle")}
                </h2>
                <p className="text-xs text-text-muted leading-relaxed">
                  {t("notes.emptyHint")}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => void handleStartNewNote()}
                leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
              >
                {t("notes.newNote")}
              </Button>
            </div>
          ) : (
            <>
              {/* Editor Toolbar */}
              <div className="px-4 py-2.5 border-b border-border/70 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setMobilePane("list")}
                    className="md:hidden px-2 shrink-0"
                    aria-label={t("notes.backToList")}
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </Button>

                  <label htmlFor="note-title-input" className="sr-only">
                    {t("notes.titleAria")}
                  </label>
                  <input
                    ref={titleInputRef}
                    id="note-title-input"
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder={t("notes.titlePlaceholder")}
                    maxLength={NOTE_TITLE_MAX_LENGTH}
                    className="w-full min-w-0 bg-transparent text-text font-heading font-bold text-sm sm:text-base placeholder:text-text-dim/50 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    id="btn-pin-note"
                    variant="ghost"
                    size="icon"
                    onClick={() => void handleTogglePin()}
                    aria-pressed={draftPinned}
                    aria-label={
                      draftPinned ? t("notes.unpin") : t("notes.pin")
                    }
                    title={draftPinned ? t("notes.unpin") : t("notes.pin")}
                    className={cn(
                      "w-8 h-8",
                      draftPinned
                        ? "text-brand bg-brand/10 hover:bg-brand/15"
                        : "text-text-muted hover:text-text"
                    )}
                  >
                    <Pin
                      className={cn(
                        "w-4 h-4",
                        draftPinned && "fill-brand/30"
                      )}
                      aria-hidden="true"
                    />
                  </Button>

                  <Button
                    type="button"
                    id="btn-copy-note"
                    variant="ghost"
                    size="icon"
                    disabled={!hasPersistableContent}
                    onClick={() => void handleCopy()}
                    aria-label={t("notes.copy")}
                    title={t("notes.copy")}
                    className="w-8 h-8 text-text-muted hover:text-text"
                  >
                    {isCopied ? (
                      <Check
                        className="w-4 h-4 text-brand"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    )}
                  </Button>

                  <Button
                    type="button"
                    id="btn-delete-note"
                    variant="ghost"
                    size="icon"
                    onClick={() => setConfirmingDelete((prev) => !prev)}
                    aria-label={t("notes.delete")}
                    title={t("notes.delete")}
                    className="w-8 h-8 text-text-muted hover:text-status-weak hover:bg-status-weak/10"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {/* Inline Delete Confirmation Bar (non-shifting dedicated strip) */}
              {confirmingDelete && (
                <div className="px-4 py-2 bg-status-weak/10 border-b border-status-weak/30 flex items-center justify-between gap-3 shrink-0">
                  <span
                    id="delete-note-confirm-label"
                    className="text-xs font-medium text-status-weak"
                  >
                    {t("notes.deleteConfirm")}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={deleteNoteMutation.isPending}
                      isLoading={deleteNoteMutation.isPending}
                      onClick={() => void handleConfirmDelete()}
                    >
                      {t("notes.confirmDelete")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={deleteNoteMutation.isPending}
                      onClick={() => setConfirmingDelete(false)}
                      autoFocus
                    >
                      {t("common.cancel")}
                    </Button>
                  </div>
                </div>
              )}

              {/* Note Body Textarea */}
              <div className="flex-1 min-h-0 p-4 flex flex-col">
                <label htmlFor="note-content-textarea" className="sr-only">
                  {t("notes.contentAria")}
                </label>
                <textarea
                  ref={contentTextareaRef}
                  id="note-content-textarea"
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  placeholder={t("notes.contentPlaceholder")}
                  maxLength={NOTE_CONTENT_MAX_LENGTH}
                  autoFocus={!isCreatingNew}
                  className="flex-1 w-full h-full min-h-[200px] bg-transparent text-text text-sm sm:text-[15px] leading-relaxed placeholder:text-text-dim/45 focus:outline-none resize-none"
                />
              </div>

              {/* Editor Footer */}
              <div className="px-4 py-2.5 border-t border-border/60 bg-surface-subtle/20 flex items-center justify-between gap-3 shrink-0 text-xs">
                <div
                  className="flex items-center gap-2 text-text-dim min-w-0"
                  role="status"
                  aria-live="polite"
                >
                  {saveStatus === "saving" ? (
                    <span className="inline-flex items-center gap-1.5 text-brand font-medium">
                      <Loader2
                        className="w-3.5 h-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      {t("notes.statusSaving")}
                    </span>
                  ) : saveStatus === "error" ? (
                    <span className="text-status-weak font-medium">
                      {t("notes.statusError")}
                    </span>
                  ) : isDirty ? (
                    <span className="text-text-muted">
                      {t("notes.statusUnsaved")}
                    </span>
                  ) : saveStatus === "saved" ? (
                    <span className="inline-flex items-center gap-1 text-status-strong font-medium">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {t("notes.statusSaved")}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-[11px] text-text-dim">
                    {draftContent.length} / {NOTE_CONTENT_MAX_LENGTH}
                  </span>
                  <Button
                    type="button"
                    id="btn-save-note"
                    size="sm"
                    disabled={
                      !isDirty ||
                      !hasPersistableContent ||
                      createNoteMutation.isPending ||
                      updateNoteMutation.isPending
                    }
                    onClick={() => void persistCurrentDraft()}
                  >
                    {t("notes.saveBtn")}
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </dialog>
  );

  if (typeof document === "undefined") {
    return modalContent;
  }

  if (!mounted) {
    return null;
  }

  return createPortal(modalContent, document.body);
}
