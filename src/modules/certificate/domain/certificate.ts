import type { Question } from "../../question/domain/question.ts";
export type Meta = {
  id: string;
  title: string;
  description?: string;
  roles?: string[];
  category?: string;
  logo?: string;
  language?: string;
  isPublished?: boolean;
  provider?: string;
  code?: string;
};
export type Bank = Meta & { questions: Question[] };
export type Edition = Bank & { version: number; highWater?: number };
export type Outline = Meta & {
  version: number;
  ids: number[];
  numbers?: Record<number, number>;
};
