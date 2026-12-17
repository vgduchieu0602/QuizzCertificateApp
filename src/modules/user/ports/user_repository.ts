import type { Member } from "../../domain.ts";
export interface UserRepository {
  pageSize(): Promise<number>;
  setPageSize(size: number): Promise<void>;
  find(email: string): Promise<Member | null>;
  list(): Promise<Member[]>;
  save(m: Member): Promise<void>;
}
