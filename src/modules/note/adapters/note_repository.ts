import type { NoteRepository } from "../ports/note_repository.ts";
// Stage this field on the working copy. PracticeRepository commits all journal fields atomically.
export const noteRepository: NoteRepository = {
  set(target, value) {
    target.note = value;
  },
};
