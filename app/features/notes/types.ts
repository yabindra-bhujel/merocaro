export type NoteEditorMode = "write" | "split" | "preview";
export type NoteFilter = "all" | "pinned" | "checklists";
export type NoteKind = "checklist" | "code" | "note";

export interface ChecklistStats {
  total: number;
  checked: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NoteCreateInput {
  title?: string;
  content?: string;
  pinned?: boolean;
}

export interface NoteUpdateInput {
  title: string;
  content: string;
  pinned: boolean;
}
