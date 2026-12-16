import type { Journal, Question, Note } from "../../domain.ts";
import type { NoteRepository } from "../ports/note_repository.ts";
import { requireThat } from "../../shared/domain/error.ts";
export function setNote(
  repo: NoteRepository,
  target: Journal,
  value: Note,
  q: Question,
) {
  requireThat(value.length <= 10000, "Ghi chú quá dài.");
  repo.set(target, value);
}
