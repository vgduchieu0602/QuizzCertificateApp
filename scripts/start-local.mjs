// Only starts the isolated Docker stack for development. Never use cloud credentials here.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const cli = ".quizlab/node_modules/supabase/dist/supabase.js";
const localUrl = "http://127.0.0.1:54321";
function supabase(...args) {
  return execFileSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}
if (process.argv.includes("--stop")) {
  supabase("stop");
  process.exit(0);
}
if (existsSync(".env.local")) {
  const env = readFileSync(".env.local", "utf8");
  if (!env.split(/\r?\n/).includes("NEXT_PUBLIC_SUPABASE_URL=" + localUrl))
    throw Error(
      "Cấu hình hiện tại không phải Supabase cục bộ. Hãy dùng npm run dev.",
    );
}
if (process.env.SUPABASE_SECRET_KEY || process.env.NEXT_PUBLIC_SUPABASE_URL)
  throw Error("Vui lòng mở terminal khác không chứa biến Supabase.");
console.log("Đang mở Supabase cục bộ. Cần Docker Desktop.");
supabase(
  "start",
  "-x",
  "realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor",
);
const env = JSON.parse(supabase("status", "-o", "json"));
if (env.API_URL !== localUrl || !env.PUBLISHABLE_KEY || !env.SECRET_KEY)
  throw Error("Chưa đọc được cấu hình Supabase cục bộ.");
if (!existsSync(".env.local")) {
  writeFileSync(
    ".env.local",
    [
      "NEXT_PUBLIC_SUPABASE_URL=" + localUrl,
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=" + env.PUBLISHABLE_KEY,
      "SUPABASE_SECRET_KEY=" + env.SECRET_KEY,
      "NEXT_PUBLIC_GOOGLE_LOGIN=false",
      "",
    ].join("\n"),
    { flag: "wx" },
  );
}
function local(script) {
  execFileSync(
    process.execPath,
    ["--env-file=.env.local", "scripts/" + script + ".mjs"],
    { stdio: "inherit" },
  );
}
supabase("migration", "up", "--local");
for (const mode of ["migrate", "sync"])
  execFileSync(
    process.execPath,
    [
      "--env-file=.env.local",
      "scripts/sync_data.ts",
      mode,
      ...(mode === "sync" ? ["--startup"] : []),
    ],
    { stdio: "inherit" },
  );
if (!existsSync(".quizlab/accounts.json")) local("local-accounts");
console.log(
  "Tài khoản thử nghiệm trên máy này nằm trong .quizlab/accounts.json.",
);
