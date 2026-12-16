import { z } from "zod";
import { parseBank } from "./input.ts";
import { Invalid, requireThat, type Bank } from "../modules/domain.ts";

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
const keyword = z.union([
  z.string().min(1),
  z.strictObject({
    text: z.string().min(1),
    kind: z.enum(["correct", "incorrect", "clue"]).optional(),
    occurrence: z.number().int().positive().optional(),
  }),
]);
const words = z.array(keyword).default([]);
const str = z.string();
const key = str.regex(/^[A-Z]$/);
export const schema = z.strictObject({
  schemaVersion: z.literal(2),
  certificate: z.strictObject({
    id,
    name: str.min(1),
    provider: str.default(""),
    code: str.default(""),
    description: str.default(""),
    roles: z.array(str).default([]),
    category: str.default(""),
    logo: str.default(""),
    language: str.default("en"),
    isPublished: z.boolean().default(true),
  }),
  questions: z
    .array(
      z.strictObject({
        id,
        number: z.number().int().positive(),
        type: z.enum(["single_choice", "multiple_choice"]),
        question: str.min(1),
        keywords: words,
        options: z
          .array(
            z.strictObject({
              id: key,
              text: str.min(1),
              explanation: str.default(""),
              keywords: words,
            }),
          )
          .min(2)
          .max(26),
        correctAnswers: z.array(key).min(1),
        explanation: str.default(""),
        references: z.array(str).default([]),
        communityVotes: z
          .array(
            z.strictObject({
              answers: z.array(key),
              percentage: z.number().min(0).max(100),
            }),
          )
          .default([]),
        note: str.default(""),
        images: z.array(str).default([]),
        tags: z.array(str).default([]),
      }),
    )
    .max(3000),
});
export function documentOf(bank: Bank) {
  const {
    id,
    title: name,
    code,
    provider,
    description,
    roles,
    category,
    logo,
    language,
    isPublished,
  } = bank;
  return schema.parse({
    schemaVersion: 2,
    certificate: {
      id,
      name,
      code,
      provider,
      description,
      roles,
      category,
      logo,
      language,
      isPublished,
    },
    questions: bank.questions.map((q) => ({
      id: q.uid ?? id + "-" + String(q.n).padStart(3, "0"),
      number: q.number ?? q.n,
      type: q.answer.length === 1 ? "single_choice" : "multiple_choice",
      question: q.stem,
      keywords: q.keywords,
      options: q.options.map(({ k, ...o }) => ({ ...o, id: k })),
      correctAnswers: q.answer,
      explanation: q.explanation,
      references: q.refs,
      communityVotes: q.votes?.map((v) => ({
        answers: v.ans,
        percentage: v.pct,
      })),
      note: q.note,
      images: q.images,
      tags: q.tags,
    })),
  });
}
// Numeric keys remain stable across reordering and edits, including pre-v2 progress.
export function readDocument(
  raw: unknown,
  registry: Record<string, number> = {},
): Bank {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const e = parsed.error.issues[0];
    throw new Invalid(e.path.join(".") + " · " + e.message);
  }
  const {
    certificate: { name, ...meta },
    questions,
  } = parsed.data;
  const ids = new Set<string>();
  const numbers = new Set<number>();
  let max = Object.values(registry).reduce((a, b) => Math.max(a, b), 0);
  return parseBank({
    ...meta,
    title: name,
    questions: questions.map((q) => {
      requireThat(
        !ids.has(q.id) && !numbers.has(q.number),
        "Trùng ID hoặc số câu: " + q.id,
      );
      requireThat(
        (q.type === "single_choice") === (q.correctAnswers.length === 1),
        "Kiểm tra loại câu " + q.id,
      );
      ids.add(q.id);
      numbers.add(q.number);
      return {
        n: Object.hasOwn(registry, q.id) ? registry[q.id] : ++max,
        uid: q.id,
        number: q.number,
        stem: q.question,
        keywords: q.keywords,
        answer: q.correctAnswers,
        options: q.options.map(({ id, ...o }) => ({ ...o, k: id })),
        explanation: q.explanation,
        refs: q.references,
        votes: q.communityVotes.map((v) => ({
          ans: v.answers,
          pct: v.percentage,
        })),
        note: q.note,
        images: q.images,
        tags: q.tags,
      };
    }),
  });
}
export function importBank(raw: unknown) {
  if (raw && typeof raw === "object" && "schemaVersion" in raw)
    return readDocument(raw);
  return readDocument(documentOf(parseBank(raw)));
}
