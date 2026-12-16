import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  unlinkSync,
  rmdirSync,
  readdirSync,
} from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { dataStore } from "../../src/composition/bindings.ts";
import { serverClient } from "../../src/infrastructure/supabase/server_client.ts";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, "http://127.0.0.1:54321");
const db = serverClient(),
  repo = dataStore(),
  id = "sync-" + randomUUID();
mkdirSync(".quizlab", { recursive: true });
const cwd = mkdtempSync(".quizlab/check-"),
  dir = cwd + "/data/certificates",
  path = dir + "/" + id + ".json";
mkdirSync(dir, { recursive: true });
const sync = () =>
  execFileSync(
    process.execPath,
    [resolve("scripts/sync_data.ts"), "sync", id],
    { cwd, stdio: "pipe" },
  );
const doc = JSON.parse(
  readFileSync("data/templates/certificate.template.json", "utf8"),
);
doc.certificate.id = id;
doc.certificate.isPublished = false;
const save = () => writeFileSync(path, JSON.stringify(doc));
try {
  save();
  sync();
  doc.questions.reverse();
  doc.questions[1].options[0].explanation = "Sửa trên máy";
  save();
  sync();
  const bank = await repo.edition(id);
  assert.equal(bank.questions[1].n, 1);
  assert.equal(bank.questions[1].options[0].explanation, "Sửa trên máy");
  await repo.publish({ ...bank, title: "Admin sửa" }, 2);
  sync();
  assert.equal(
    JSON.parse(readFileSync(path, "utf8")).certificate.name,
    "Admin sửa",
  );
  await repo.publish({ ...bank, title: "Admin sửa lần hai" }, 3);
  doc.certificate.name = "Sửa cùng lúc";
  save();
  assert.throws(sync, /Xung đột/);
  assert.equal(
    JSON.parse(readFileSync(path, "utf8")).certificate.name,
    "Sửa cùng lúc",
  );
  assert.equal((await repo.edition(id)).title, "Admin sửa lần hai");
  console.log(
    "File → Storage, stable IDs, Storage → file, conflict protection OK",
  );
} finally {
  const { data } = await db
    .from("certificate_versions")
    .select("path")
    .eq("id", id);
  if (data?.length) {
    await db.storage.from("certificates").remove(data.map((x) => x.path));
    await db.from("certificate_versions").delete().eq("id", id);
    await db.from("certificates").delete().eq("id", id);
    await db
      .from("audit_logs")
      .delete()
      .like("target", id + "/%");
  }
  unlinkSync(path);
  rmdirSync(dir);
  rmdirSync(cwd + "/data");
  if (existsSync(cwd + "/.quizlab")) {
    for (const name of readdirSync(cwd + "/.quizlab"))
      if (/^sync-[a-f0-9]+$/.test(name)) unlinkSync(cwd + "/.quizlab/" + name);
    rmdirSync(cwd + "/.quizlab");
  }
  rmdirSync(cwd);
}
