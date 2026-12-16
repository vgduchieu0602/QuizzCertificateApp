import type { Member } from "../../domain.ts";
export interface UserRepository {
  find(email: string): Promise<Member | null>;
  list(): Promise<Member[]>;
  save(m: Member): Promise<void>;
}
