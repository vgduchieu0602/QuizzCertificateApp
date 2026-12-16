import type { Question } from "../../question/domain/question.ts";
export type Stroke = {
  field: string;
  start: number;
  end: number;
  quote: string;
};
export function validStroke(q: Question, r: Stroke) {
  const text =
    r.field === "stem" ? q.stem : q.options.find((o) => o.k === r.field)?.text;
  return (
    !!text &&
    r.start >= 0 &&
    r.start < r.end &&
    r.end <= text.length &&
    text.slice(r.start, r.end) === r.quote
  );
}
