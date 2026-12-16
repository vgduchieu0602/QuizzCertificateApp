import type { UserRepository } from "../ports/user_repository.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
export const userRepository = (db: SupabaseClient): UserRepository => ({
  async find(email) {
    const { data, error } = await db
      .from("memberships")
      .select("*")
      .eq("email", email)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
  async list() {
    const { data, error } = await db
      .from("memberships")
      .select("*")
      .order("email");
    if (error) throw error;
    return data;
  },
  async save(m) {
    const { error } = await db.from("memberships").upsert(m);
    if (error) throw error;
  },
});
