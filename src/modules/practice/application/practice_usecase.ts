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
  orderFor,
} from "../../domain.ts";
export type Play = { id: string } & (
  | { op: "start"; revision: number; settings: Settings }
  | ({ runId: string; index: number } & (
      | { op: "show" }
      | { op: "move" | "finish"; revision: number }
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
      answer?: Answer,
    ) => Promise<VisibleQuestion>;
  },
  attempts: { record: (run: Run, s: Study, n: number, a: Answer) => void },
  actor: Actor,
  c: Play,
) {
  const study = (await db.studies(actor.id, c.id))[c.id] ?? emptyStudy();
  if (c.op !== "show") requireThat(c.revision === study.revision, stale);
  async function save(id: string) {
    study.revision++;
    await db.save(actor.id, id, study);
  }
  if (c.op === "start") {
    const bank = await catalog.edition(c.id);
    requireThat(
      bank && bank.isPublished !== false && bank.questions.length,
      "Không tìm thấy chứng chỉ.",
    );
    const order = orderFor(
      bank.questions.map((q) => q.n),
      study,
      c.settings,
    );
    const started = new Date().toISOString();
    const previous = study.runs[0];
    if (previous && !previous.ended) previous.ended = started;
    study.runs.unshift({
      id: crypto.randomUUID(),
      version: bank.version,
      started,
      mode: c.settings.mode,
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
  const q = bank?.questions.find((q) => q.n === run.order[c.index]);
  requireThat(q, "Không tìm thấy câu hỏi.");
  if (c.op !== "show") {
    requireThat(!run.ended && run === study.runs[0], "Phiên đã kết thúc.");
    if (c.op === "answer") {
      requireThat(
        !run.answers[q.n] && c.index === run.index,
        "Câu đã được chấm hoặc đã chuyển câu.",
      );
      const answer = grade(q, c.sel);
      attempts.record(run, study, q.n, answer);
    }
    if (c.op === "finish") run.ended = new Date().toISOString();
    run.index = c.index;
    await save(c.id);
  }
  return {
    study,
    question: await questions.show(bank!, q.n, run.answers[q.n]),
  };
}
