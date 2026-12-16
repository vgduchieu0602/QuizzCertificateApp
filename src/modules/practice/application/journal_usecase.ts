import type { PracticeRepository } from "../ports/practice_repository.ts";
import type { CertificateRepository } from "../../certificate/ports/certificate_repository.ts";
import {
  emptyJournal,
  requireThat,
  stale,
  type Actor,
  type Journal,
  type Question,
} from "../../domain.ts";
export async function writeEntry(
  db: PracticeRepository,
  catalog: CertificateRepository,
  actor: Actor,
  c: {
    id: string;
    n: number;
    version: number;
    revision: number;
    entry: Journal;
  },
  apply: (target: Journal, q: Question) => void,
) {
  const s = (await db.studies(actor.id, c.id))[c.id];
  requireThat(s && s.revision === c.revision, stale);
  requireThat(
    s.runs.some((r) => r.version === c.version && r.order.includes(c.n)),
    "Câu không thuộc phiên.",
  );
  const bank = await catalog.edition(c.id, c.version),
    q = bank?.questions.find((q) => q.n === c.n);
  requireThat(q, "Câu không tồn tại.");
  apply((s.entries[c.n] ??= emptyJournal()), q);
  s.revision++;
  await db.save(actor.id, c.id, s, c.n);
  return { study: s };
}
