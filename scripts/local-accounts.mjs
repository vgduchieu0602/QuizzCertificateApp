import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
if (existsSync(".quizlab/accounts.json"))
  throw Error("Local test accounts already created.");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (new URL(url).hostname !== "127.0.0.1")
  throw Error("Only for local Supabase");
const api = createClient(url, process.env.SUPABASE_SECRET_KEY);
const accounts = [];
await mkdir(".quizlab", { recursive: true });
for (const role of ["admin", "learner"]) {
  const email = role + "-" + randomBytes(4).toString("hex") + "@example.com";
  const password = randomBytes(18).toString("hex");
  const created = await api.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error) throw created.error;
  const { error } = await api
    .from("memberships")
    .insert({ email, admin: role === "admin" });
  if (error) throw error;
  accounts.push({ role, email, password });
}
await writeFile(".quizlab/accounts.json", JSON.stringify(accounts, null, 2), {
  flag: "wx",
});
console.log("Local test accounts created in .quizlab/accounts.json");
