export const NOTE_TITLE_MAX_LENGTH = 150;
export const NOTE_CONTENT_MAX_LENGTH = 10000;

export interface UserNoteItem {
  id: string;
  userId: string;
  title: string;
  content: string;
  isPinned: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface NotesFilter {
  search?: string;
}

export interface CreateNoteInput {
  title?: string;
  content?: string;
  isPinned?: boolean;
}

export interface UpdateNoteInput {
  title?: string;
  content?: string;
  isPinned?: boolean;
}
