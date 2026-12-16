import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const local = process.env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:54321";
const watch = local
  ? spawn(process.execPath, ["scripts/sync_data.ts", "watch"], {
      stdio: "inherit",
    })
  : null;
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "--webpack",
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);
server.on("exit", (code) => {
  watch?.kill();
  process.exitCode = code ?? 0;
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    watch?.kill();
    server.kill();
  });
