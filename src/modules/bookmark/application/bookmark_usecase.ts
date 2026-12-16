import type { Journal, Question, Bookmark } from "../../domain.ts";
import type { BookmarkRepository } from "../ports/bookmark_repository.ts";
import { requireThat } from "../../shared/domain/error.ts";
export function setBookmark(
  repo: BookmarkRepository,
  target: Journal,
  value: Bookmark,
  q: Question,
) {
  requireThat(typeof value === "boolean", "Đánh dấu không hợp lệ.");
  repo.set(target, value);
}
