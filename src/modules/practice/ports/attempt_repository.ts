import type { Run, Study, Answer } from "../../domain.ts";
export interface AttemptRepository {
  record(run: Run, s: Study, n: number, a: Answer): void;
}
