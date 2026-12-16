import type { AuthRepository } from "../ports/auth_repository.ts";
export const authenticate = (repo: AuthRepository, token: string) =>
  token ? repo.verify(token) : null;
