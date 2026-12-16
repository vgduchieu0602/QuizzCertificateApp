import type { Run, Study, Answer } from "../../domain.ts";
import type { AttemptRepository } from "../ports/attempt_repository.ts";
import { requireThat } from "../../shared/domain/error.ts";
export function recordAttempt(
  repo: AttemptRepository,
  run: Run,
  s: Study,
  n: number,
  a: Answer,
) {
  requireThat(!run.answers[n], "Câu đã được chấm.");
  repo.record(run, s, n, a);
}
