import { z } from "zod";
import { modes, Invalid, keywordRanges } from "../modules/domain.ts";
const id = z
  .string()
  .regex(
    /^[a-z0-9_-]{1,80}$/i,
    "Mã chứng chỉ chỉ dùng chữ Latin, số, gạch ngang và gạch dưới.",
  );
const str = z.string().trim().min(1, "Không được để trống.");
const pos = z.number().int().positive();
const idx = z.number().int().nonnegative();
const key = z.string().regex(/^[A-Z]$/, "Dùng chữ cái A–Z.");
const keywords = z
  .array(
    z.union([
      str,
      z.object({
        text: str,
        kind: z.enum(["clue", "correct", "incorrect"]).optional(),
        occurrence: pos.optional(),
      }),
    ]),
  )
  .optional();
const optional = z.string().optional();
const option = z.object({ k: key, text: str, explanation: optional, keywords });
const question = z
  .object({
    n: pos,
    uid: id.optional(),
    number: pos.optional(),
    images: z.array(str).optional(),
    tags: z.array(str).optional(),
    stem: str,
    answer: z.array(key).min(1),
    options: z.array(option).min(2).max(26),
    explanation: optional,
    keywords,
    note: optional,
    refs: z.array(str).optional(),
    votes: z
      .array(
        z.object({ ans: z.array(key).min(1), pct: z.number().min(0).max(100) }),
      )
      .optional(),
  })
  .superRefine((q, ctx) => {
    function error(message: string) {
      ctx.addIssue({
        code: "custom",
        message: "Câu #" + (q.number ?? q.n) + " · " + message,
      });
    }
    const keys = new Set(q.options.map((o) => o.k));
    if (keys.size !== q.options.length) error("Mã phương án bị trùng.");
    for (const list of [q.answer, ...(q.votes ?? []).map((v) => v.ans)]) {
      if (list.some((k) => !keys.has(k)) || new Set(list).size !== list.length)
        error("Kiểm tra mã đáp án hoặc bình chọn.");
    }
    for (const part of [
      { k: "Đề", text: q.stem, keywords: q.keywords },
      ...q.options,
    ]) {
      for (const word of part.keywords ?? [])
        if (!keywordRanges(part.text, [word]).length) {
          const keyword = typeof word === "string" ? word : word.text;
          error(
            `${part.k} có từ khóa không khớp nội dung: ${JSON.stringify(keyword)}.`,
          );
        }
    }
  });
export const bankSchema = z
  .object({
    id: id.refine((v) => v !== "new", "Mã new dành riêng cho trang tạo mới."),
    title: str,
    description: optional,
    roles: z.array(str).optional(),
    category: optional,
    logo: optional,
    language: optional,
    isPublished: z.boolean().optional(),
    code: optional,
    provider: optional,
    questions: z.array(question).max(3000),
  })
  .superRefine((b, ctx) => {
    const ids = new Set<number>();
    for (const q of b.questions) {
      if (ids.has(q.n))
        ctx.addIssue({ code: "custom", message: "Câu #" + q.n + " trùng mã." });
      ids.add(q.n);
    }
  });
export function parseBank(raw: unknown) {
  const value = bankSchema.safeParse(raw);
  if (!value.success) {
    const issue = value.error.issues[0];
    throw new Invalid((issue.path.join(".") || "JSON") + " · " + issue.message);
  }
  return value.data;
}
const base = { id };
const write = { ...base, revision: idx };
const run = { ...base, runId: z.string().uuid(), index: idx };
const settings = z
  .object({
    mode: z
      .enum(
        Object.keys(modes) as [keyof typeof modes, ...(keyof typeof modes)[]],
      )
      .or(z.literal("continuous")),
    feedback: z.enum(["immediate", "deferred"]).default("immediate"),
    from: idx,
    to: idx,
    count: idx,
    shuffle: z.boolean(),
  })
  .transform(({ mode, feedback, ...rest }) => ({
    ...rest,
    mode: mode === "continuous" ? ("all" as const) : mode,
    feedback: mode === "continuous" ? ("deferred" as const) : feedback,
  }));
export const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("list") }),
  z.object({ op: z.literal("members") }),
  z.object({
    op: z.literal("member"),
    member: z.object({
      email: z.email().toLowerCase(),
      active: z.boolean(),
      admin: z.boolean(),
    }),
  }),
  z.strictObject({ op: z.literal("admin"), id }),
  z.object({ op: z.literal("pageSize"), pageSize: pos.max(100) }),
  z.object({ op: z.literal("publish"), bank: bankSchema, version: idx }),
  z.object({ op: z.literal("start"), ...write, settings }),
  z.object({ op: z.literal("show"), ...run }),
  z.object({ op: z.literal("move"), ...run, revision: idx }),
  z.object({ op: z.literal("finish"), ...run, revision: idx }),
  z.object({ op: z.literal("flag"), ...run, revision: idx }),
  z.object({
    op: z.literal("deleteHistory"),
    ...write,
    runId: run.runId.nullable(),
  }),
  z.object({
    op: z.literal("answer"),
    ...run,
    revision: idx,
    sel: z.array(key),
  }),
  z.object({
    op: z.literal("journal"),
    ...write,
    n: pos,
    version: pos,
    entry: z.object({
      marked: z.boolean(),
      note: z.string().max(10000),
      strokes: z
        .array(
          z.object({
            field: z.string(),
            start: idx,
            end: pos,
            quote: z.string().min(1),
          }),
        )
        .max(500),
    }),
  }),
]);
