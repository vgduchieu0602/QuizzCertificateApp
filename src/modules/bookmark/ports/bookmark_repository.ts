import type { Journal, Bookmark } from "../../domain.ts";
export interface BookmarkRepository {
  set(target: Journal, value: Bookmark): void;
}
