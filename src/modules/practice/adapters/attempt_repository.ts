import type { AttemptRepository } from "../ports/attempt_repository.ts";
// Stage both changes for the same quiz_commit transaction.
export const attemptRepository: AttemptRepository = {
  record(run, s, n, a) {
    run.answers[n] = a;
    s.last[n] = a.ok;
  },
};
