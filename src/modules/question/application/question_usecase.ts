import type { Edition } from "../../domain.ts";
import type { QuestionRepository } from "../ports/question_repository.ts";
import { requireThat } from "../../shared/domain/error.ts";
import { reveal } from "../domain/question.ts";
export async function showQuestion(
  repo: QuestionRepository,
  bank: Edition,
  n: number,
  includeSolution = false,
) {
  const q = repo.get(bank, n);
  requireThat(q, "Không tìm thấy câu hỏi.");
  return reveal(q, includeSolution);
}
