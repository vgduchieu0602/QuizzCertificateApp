import type { Answer } from "../../practice/domain/attempt.ts";
export type Keyword =
  | string
  | {
      text: string;
      kind?: "correct" | "incorrect" | "clue";
      occurrence?: number;
    };
export type Option = {
  k: string;
  text: string;
  explanation?: string;
  keywords?: Keyword[];
};
export type Question = {
  n: number;
  uid?: string;
  number?: number;
  images?: string[];
  tags?: string[];
  stem: string;
  answer: string[];
  options: Option[];
  keywords?: Keyword[];
  note?: string;
  explanation?: string;
  refs?: string[];
  votes?: { ans: string[]; pct: number }[];
};
export type VisibleQuestion = Pick<
  Question,
  "n" | "number" | "images" | "stem" | "note" | "options"
> & { count: number; solution?: Question };
export function reveal(q: Question, answer?: Answer): VisibleQuestion {
  return {
    n: q.n,
    number: q.number,
    images: q.images,
    stem: q.stem,
    note: q.note,
    count: q.answer.length,
    options: q.options.map(({ k, text }) => ({ k, text })),
    solution: answer ? q : undefined,
  };
}
export function keywordRanges(
  text: string,
  words: Keyword[] = [],
  fallback = "clue",
) {
  return words.flatMap((w) => {
    const value = typeof w === "string" ? w : w.text;
    const nth = typeof w === "string" ? undefined : w.occurrence;
    const color = typeof w === "string" ? fallback : (w.kind ?? fallback);
    const ranges: { start: number; end: number; color: string }[] = [];
    if (!value) return ranges;
    let i = 0,
      start = 0;
    while ((start = text.indexOf(value, start)) >= 0) {
      if (!nth || ++i === nth)
        ranges.push({ start, end: start + value.length, color });
      start += value.length;
    }
    return ranges;
  });
}
