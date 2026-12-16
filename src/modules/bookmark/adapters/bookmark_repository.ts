import type { BookmarkRepository } from "../ports/bookmark_repository.ts";
// Stage this field on the working copy. PracticeRepository commits all journal fields atomically.
export const bookmarkRepository: BookmarkRepository = {
  set(target, value) {
    target.marked = value;
  },
};
