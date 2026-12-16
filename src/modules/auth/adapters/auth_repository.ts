import type { AuthRepository } from "../ports/auth_repository.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
export const authRepository = (db: SupabaseClient): AuthRepository => ({
  async verify(token) {
    const {
      data: { user },
      error,
    } = await db.auth.getUser(token);
    return error || !user?.email || !user.email_confirmed_at
      ? null
      : { id: user.id, email: user.email.toLowerCase() };
  },
});
