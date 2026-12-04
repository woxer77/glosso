import { create } from "zustand";
import { useTranslateStore } from "@/modules/translate";

export interface NotesStoreState {
  isOpen: boolean;
  selectedNoteId: string | null;
  isCreatingNew: boolean;

  open: (noteId?: string) => void;
  close: () => void;
  toggle: () => void;
  selectNote: (noteId: string | null) => void;
  startNewNote: () => void;
}

export const useNotesStore = create<NotesStoreState>((set, get) => ({
  isOpen: false,
  selectedNoteId: null,
  isCreatingNew: false,

  open: (noteId) => {
    if (useTranslateStore.getState().isOpen) {
      useTranslateStore.getState().close();
    }
    set({
      isOpen: true,
      ...(noteId !== undefined
        ? { selectedNoteId: noteId, isCreatingNew: false }
        : {}),
    });
  },

  close: () =>
    set({
      isOpen: false,
    }),

  toggle: () => {
    if (get().isOpen) {
      set({ isOpen: false });
      return;
    }
    if (useTranslateStore.getState().isOpen) {
      useTranslateStore.getState().close();
    }
    set({ isOpen: true });
  },

  selectNote: (selectedNoteId) =>
    set({
      selectedNoteId,
      isCreatingNew: false,
    }),

  startNewNote: () =>
    set({
      selectedNoteId: null,
      isCreatingNew: true,
    }),
}));
