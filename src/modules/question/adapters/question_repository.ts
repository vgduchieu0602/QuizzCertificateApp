import type { QuestionRepository } from "../ports/question_repository.ts";
export const questionRepository: QuestionRepository = {
  get(bank, n) {
    return bank.questions.find((q) => q.n === n);
  },
};
