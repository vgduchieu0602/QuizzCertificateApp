import type { Identity } from "../../domain.ts";
export interface AuthRepository {
  verify(token: string): Promise<Identity | null>;
}
