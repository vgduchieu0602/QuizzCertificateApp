import type { HighlightRepository } from "../ports/highlight_repository.ts";
// Stage this field on the working copy. PracticeRepository commits all journal fields atomically.
export const highlightRepository: HighlightRepository = {
  set(target, value) {
    target.strokes = value;
  },
};
