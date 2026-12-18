import type { PracticeRepository } from "../ports/practice_repository.ts";
import { requireThat, stale } from "../../shared/domain/error.ts";
import type { CertificateRepository } from "../../certificate/ports/certificate_repository.ts";

import {
  type Study,
  type Actor,
  type Run,
  type Answer,
  type Edition,
  type VisibleQuestion,
  type Settings,
  emptyStudy,
  grade,
  validateSelection,
  orderFor,
} from "../../domain.ts";
export type Play = { id: string } & (
  | { op: "start"; revision: number; settings: Settings }
  | { op: "deleteHistory"; revision: number; runId: string | null }
  | ({ runId: string; index: number } & (
      | { op: "show" }
      | { op: "move" | "finish" | "flag"; revision: number }
      | { op: "answer"; revision: number; sel: string[] }
    ))
);
export async function play(
  db: PracticeRepository,
  catalog: CertificateRepository,
  questions: {
    show: (
      bank: Edition,
      n: number,
      includeSolution?: boolean,
    ) => Promise<VisibleQuestion>;
  },
  attempts: { record: (run: Run, s: Study, n: number, a: Answer) => void },
  actor: Actor,
  c: Play,
) {
  if (c.op === "deleteHistory") {
    await db.deleteHistory(actor.id, c.id, c.revision, c.runId);
    return {};
  }
  const study = (await db.studies(actor.id, c.id))[c.id] ?? emptyStudy();
  if (c.op !== "show") requireThat(c.revision === study.revision, stale);
  async function save(id: string) {
    study.revision++;
    await db.save(actor.id, id, study);
  }
  async function finish(run: Run, ended: string, edition?: Edition) {
    if (run.feedback === "deferred") {
      const bank = edition ?? (await catalog.edition(c.id, run.version));
      requireThat(bank, "Không tìm thấy bộ đề của phiên.");
      const questions = new Map(bank.questions.map((q) => [q.n, q]));
      for (const [key, sel] of Object.entries(run.pending ?? {})) {
        const q = questions.get(Number(key));
        requireThat(q, "Không tìm thấy câu hỏi.");
        attempts.record(run, study, q.n, grade(q, sel));
      }
      run.pending = {};
    }
    run.ended = ended;
  }
  if (c.op === "start") {
    const bank = await catalog.edition(c.id);
    requireThat(
      bank && bank.isPublished !== false && bank.questions.length,
      "Không tìm thấy chứng chỉ.",
    );
    const started = new Date().toISOString();
    const previous = study.runs[0];
    if (previous && !previous.ended) await finish(previous, started);
    const order = orderFor(
      bank.questions.map((q) => q.n),
      study,
      c.settings,
    );
    study.runs.unshift({
      id: crypto.randomUUID(),
      version: bank.version,
      started,
      mode: c.settings.mode,
      feedback: c.settings.feedback,
      order,
      index: 0,
      answers: {},
    });
    await save(c.id);
    return {
      study,
      question: await questions.show(bank, order[0]),
    };
  }
  const run = study.runs.find((r) => r.id === c.runId);
  requireThat(run && c.index < run.order.length, "Phiên không tồn tại.");
  const bank = await catalog.edition(c.id, run.version);
  let index = c.index;
  const q = bank?.questions.find((q) => q.n === run.order[index]);
  requireThat(q, "Không tìm thấy câu hỏi.");
  if (c.op !== "show") {
    requireThat(!run.ended && run === study.runs[0], "Phiên đã kết thúc.");
    if (c.op === "answer") {
      requireThat(
        !run.answers[q.n] && c.index === run.index,
        "Câu đã được chấm hoặc đã chuyển câu.",
      );
      if (run.feedback === "deferred") {
        validateSelection(q, c.sel);
        (run.pending ??= {})[q.n] = c.sel;
        if (index + 1 < run.order.length) index++;
      } else {
        attempts.record(run, study, q.n, grade(q, c.sel));
      }
    }
    if (c.op === "flag") {
      requireThat(
        run.feedback === "deferred" && index === run.index,
        "Không thể cắm cờ cho câu này.",
      );
      const flags = new Set(run.flags);
      if (flags.has(q.n)) flags.delete(q.n);
      else flags.add(q.n);
      run.flags = [...flags];
    }
    if (c.op === "finish") await finish(run, new Date().toISOString(), bank);
    run.index = index;
    await save(c.id);
  }
  return {
    study,
    question: await questions.show(
      bank!,
      run.order[index],
      !!run.ended ||
        (run.feedback === "immediate" && !!run.answers[run.order[index]]),
    ),
  };
}
