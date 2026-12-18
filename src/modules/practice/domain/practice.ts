import type { Mode, Settings, Feedback } from "./practice_mode.ts";
import type { Answer } from "./attempt.ts";
import type { Stroke } from "../../highlight/domain/highlight.ts";
import type { Note } from "../../note/domain/note.ts";
import type { Bookmark } from "../../bookmark/domain/bookmark.ts";
import type { Outline } from "../../certificate/domain/certificate.ts";
import { requireThat } from "../../shared/domain/error.ts";
export type Journal = { marked: Bookmark; note: Note; strokes: Stroke[] };
export type Run = {
  id: string;
  version: number;
  mode: Mode;
  feedback: Feedback;
  order: number[];
  index: number;
  answers: Record<number, Answer>;
  pending?: Record<number, string[]>;
  flags?: number[];
  started: string;
  ended?: string;
};
export type Study = {
  revision: number;
  entries: Record<number, Journal>;
  last: Record<number, boolean>;
  runs: Run[];
};
export type Course = Outline & { study: Study };
export function emptyStudy(): Study {
  return { revision: 0, entries: {}, last: {}, runs: [] };
}
export function emptyJournal(): Journal {
  return { marked: false, note: "", strokes: [] };
}
export function filtered(ids: number[], s: Study, mode: Mode) {
  switch (mode) {
    case "todo":
      return ids.filter((id) => s.last[id] === undefined);
    case "marked":
      return ids.filter((id) => s.entries[id]?.marked);
    case "wrong":
      return ids.filter((id) => s.last[id] === false);
    default:
      return ids.slice();
  }
}
export function orderFor(ids: number[], s: Study, settings: Settings) {
  const { mode, from, to, count, shuffle } = settings;
  let list = filtered(ids, s, mode);
  if (mode === "range") {
    requireThat(
      from >= 1 && from <= to && to <= ids.length,
      "Khoảng câu chưa hợp lệ.",
    );
    list = list.slice(from - 1, to);
  }
  if (shuffle || mode === "random") {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  if (mode === "random") {
    requireThat(count >= 1 && count <= ids.length, "Số câu chưa hợp lệ.");
    list = list.slice(0, count);
  }
  requireThat(list.length, "Chưa có câu hỏi trong nhóm này.");
  return list;
}
export function totals(run: Run) {
  const answered = Object.values(run.answers);
  const right = answered.filter((a) => a.ok).length;
  return {
    right,
    wrong: answered.length - right,
    skip:
      run.order.length -
      answered.length -
      Object.keys(run.pending ?? {}).length,
  };
}
