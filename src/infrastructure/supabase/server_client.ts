import { createClient } from "@supabase/supabase-js";
import { Invalid } from "../../modules/shared/domain/error.ts";
export function serverClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Invalid("Thiếu cấu hình Supabase trên máy chủ.");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
