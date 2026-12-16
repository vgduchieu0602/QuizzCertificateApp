import type { Journal, Question, Stroke } from "../../domain.ts";
import type { HighlightRepository } from "../ports/highlight_repository.ts";
import { requireThat } from "../../shared/domain/error.ts";
import { validStroke } from "../domain/highlight.ts";
export function setHighlight(
  repo: HighlightRepository,
  target: Journal,
  value: Stroke[],
  q: Question,
) {
  requireThat(
    value.every(
      (r) =>
        validStroke(q, r) ||
        target.strokes.some(
          (p) =>
            p.start === r.start &&
            p.end === r.end &&
            p.field === r.field &&
            p.quote === r.quote,
        ),
    ),
    "Đoạn tô không hợp lệ.",
  );
  repo.set(target, value);
}
