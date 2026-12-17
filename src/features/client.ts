import { auth } from "../infrastructure/supabase/browser_client";
import type { Command, Reply } from "../contracts/commands";
const endpoints = {
  list: "certificates",
  start: "practice",
  move: "practice",
  show: "practice",
  answer: "practice",
  finish: "practice",
  flag: "practice",
  deleteHistory: "practice",
  pageSize: "admin",
  admin: "admin",
  publish: "admin",
  members: "users",
  member: "users",
  journal: "notebook",
};
export async function request(command: Command): Promise<Reply> {
  const token = (await auth?.getSession())?.data.session?.access_token;
  if (!token) throw Error("Phiên đăng nhập đã hết hạn.");
  const response = await fetch("/api/" + endpoints[command.op], {
    method: "POST",
    headers: {
      authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error ?? "Không kết nối được máy chủ.");
  return result;
}
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Vui lòng thử lại.";
