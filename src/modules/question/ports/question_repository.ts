import type { Question, Edition } from "../../domain.ts";
export interface QuestionRepository {
  get(bank: Edition, n: number): Question | undefined;
}
