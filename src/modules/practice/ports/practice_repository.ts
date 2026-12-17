import type { Study } from "../../domain.ts";
export interface PracticeRepository {
  studies(owner: string, id?: string): Promise<Record<string, Study>>;
  save(owner: string, id: string, study: Study, n?: number): Promise<void>;
  deleteHistory(
    owner: string,
    id: string,
    revision: number,
    runId: string | null,
  ): Promise<void>;
}
