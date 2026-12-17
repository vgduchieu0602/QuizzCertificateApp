import type { Question } from "../../question/domain/question.ts";
import { requireThat } from "../../shared/domain/error.ts";
export type Answer = { sel: string[]; ok: boolean };
export function validateSelection(q: Question, sel: string[]) {
  requireThat(
    sel.length === q.answer.length &&
      new Set(sel).size === sel.length &&
      sel.every((k) => q.options.some((o) => o.k === k)),
    "Lựa chọn không hợp lệ.",
  );
}
export function grade(q: Question, sel: string[]): Answer {
  validateSelection(q, sel);
  return { sel, ok: sel.every((k) => q.answer.includes(k)) };
}
