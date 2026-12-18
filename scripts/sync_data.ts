import { dataStore } from "../src/composition/bindings.ts";
import { serverClient } from "../src/infrastructure/supabase/server_client.ts";
import { documentOf, readDocument } from "../src/contracts/document.ts";
import { parseBank } from "../src/contracts/input.ts";
import { createHash } from "node:crypto";
import {
  readdirSync,
  readFileSync,
  existsSync,
  mkdirSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import { Invalid, type Bank } from "../src/modules/domain.ts";
const mode = process.argv[2] ?? "validate";
const base = "data/certificates/";
const target = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const local = target === "http://127.0.0.1:54321";
const root =
  ".quizlab/sync-" +
  createHash("sha256").update(target).digest("hex").slice(0, 12);
const hash = (b: Bank) =>
  createHash("sha256")
    .update(JSON.stringify(documentOf(b)))
    .digest("hex");
function atomic(path: string, value: unknown) {
  const tmp = path + "." + process.pid + ".tmp";
  writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n");
  renameSync(tmp, path);
}
function read(path: string) {
  return readDocument(
    JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, "")),
  );
}
async function migrate() {
  const db = serverClient(),
    repo = dataStore();
  const { data, error } = await db
    .from("quiz_editions")
    .select("*")
    .order("version");
  if (error) throw error;
  for (const row of data) {
    const { id, title, code, provider, version, questions } = row;
    const bank = parseBank({
      id,
      title,
      code: code ?? "",
      provider: provider ?? "",
      questions,
    });
    const current = await repo.edition(id);
    if (!current || current.version < version) {
      await repo.publish(bank, version - 1);
      console.log("Đã chuyển", id, version);
    }
  }
}
async function sync({ skipInvalid = false } = {}) {
  const files = readdirSync(base).filter((file) => file.endsWith(".json"));
  const repo = mode === "validate" ? null : dataStore();
  const catalog = repo ? await repo.catalog() : [];
  const state = existsSync(root) ? JSON.parse(readFileSync(root, "utf8")) : {};
  const selected =
    process.argv[3] && !process.argv[3].startsWith("--")
      ? process.argv[3]
      : null;
  // Keep historical ACE editions in Storage without recreating the renamed seed.
  const skipLegacyAce =
    !selected && files.includes("SAAC03.json") && !files.includes("ace.json");
  const candidates = new Set([
    ...files,
    ...catalog
      .filter((c) => !skipLegacyAce || c.id !== "ace")
      .map((c) => c.id + ".json"),
  ]);
  if (selected && !candidates.has(selected + ".json"))
    throw Error("Không tìm thấy chứng chỉ " + selected);
  const problems: string[] = [];
  for (const file of candidates) {
    const id = file.slice(0, -5),
      path = base + file;
    if (selected && selected !== id) continue;
    try {
      if (!/^[a-zA-Z0-9_-]+$/.test(id))
        throw new Invalid("Mã chứng chỉ trong tên tệp không hợp lệ.");
      const disk = existsSync(path) ? read(path) : null;
      if (disk && disk.id !== id)
        throw new Invalid(
          `Tên tệp phải là ${disk.id}.json để khớp certificate.id.`,
        );
      if (!repo) {
        console.log(file, disk?.questions.length, "câu");
        continue;
      }
      const head = catalog.find((x) => x.id === id);
      const last = Object.hasOwn(state, id) ? state[id] : null;
      const a = disk ? hash(disk) : null;
      if (last && head?.version === last.version && a === last.hash) continue;
      const remote = head ? await repo.edition(id) : null;
      let b = remote ? hash(remote) : null,
        version = head?.version ?? 0;
      if (a !== b) {
        const legacy =
          remote &&
          disk &&
          id === "ace" &&
          !last &&
          JSON.stringify(documentOf(remote).questions) ===
            JSON.stringify(documentOf(disk).questions) &&
          !remote.roles?.length;
        if ((mode === "pull" && !remote) || (mode === "push" && !disk))
          throw Error("Thiếu nguồn " + id);
        const force = process.argv.includes("--confirm");
        if (
          remote &&
          disk &&
          !legacy &&
          (!last || (a !== last.hash && b !== last.hash)) &&
          !force
        )
          throw new Invalid(
            "Xung đột " +
              id +
              ". Sao lưu rồi chọn pull hoặc push kèm --confirm.",
          );
        if (
          mode === "pull" ||
          (mode !== "push" &&
            remote &&
            (!disk || (!legacy && last?.hash === a)))
        ) {
          if (!remote) continue;
          if (disk && a !== last?.hash && !force)
            throw Error("File có thay đổi. Cần --confirm");
          if ((existsSync(path) ? hash(read(path)) : null) !== a)
            throw new Invalid("File vừa thay đổi.");
          atomic(path, documentOf(remote));
          console.log("Storage →", file);
        } else if (disk) {
          if (remote && mode === "push" && !force)
            throw Error("Cần --confirm khi cập nhật.");
          await repo.publish(disk, version);
          version++;
          b = a;
          console.log(file, "→ Storage", version);
        }
      }
      Object.defineProperty(state, id, {
        enumerable: true,
        configurable: true,
        value: { version, hash: b },
      });
      atomic(root, state);
    } catch (error) {
      if (!(error instanceof Invalid || error instanceof SyntaxError))
        throw error;
      const message = `${path} · ${error.message}`;
      if (!skipInvalid) throw new Error(message, { cause: error });
      problems.push(message);
    }
  }
  return problems;
}
try {
  mkdirSync(".quizlab", { recursive: true });
  if (
    mode !== "validate" &&
    !local &&
    (!["pull", "push", "migrate"].includes(mode) ||
      !process.argv.includes("--confirm") ||
      !process.argv.includes("--cloud") ||
      (mode !== "migrate" && !process.argv[3]?.match(/^[a-zA-Z0-9_]/)))
  )
    throw Error("Cloud cần chỉ rõ ID, --cloud và --confirm.");
  if (mode === "migrate") await migrate();
  else if (mode === "watch") {
    let previous = "";
    while (true) {
      try {
        const message = (await sync({ skipInvalid: true })).join("\n");
        if (message && message !== previous) console.error(message);
        previous = message;
      } catch (e) {
        const msg = String(e);
        if (msg !== previous) console.error(msg);
        previous = msg;
      }
      await new Promise((r) => setTimeout(r, 2500));
    }
  } else if (mode === "sync" && process.argv.includes("--startup")) {
    for (const problem of await sync({ skipInvalid: true })) {
      console.error(problem);
    }
  } else {
    await sync();
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
