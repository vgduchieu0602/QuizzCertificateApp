import type { Journal, Note } from "../../domain.ts";
export interface NoteRepository {
  set(target: Journal, value: Note): void;
}
