import type { Journal, Stroke } from "../../domain.ts";
export interface HighlightRepository {
  set(target: Journal, value: Stroke[]): void;
}
