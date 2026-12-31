import type { Note, NoteCreateInput, NoteUpdateInput } from "../types";

export interface NoteRepository {
  list(): Promise<Note[]>;
  create(input?: NoteCreateInput): Promise<Note>;
  update(id: string, input: NoteUpdateInput): Promise<Note>;
  remove(id: string): Promise<void>;
}
