import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execute } from "../../src/composition/container.ts";
import { bindings } from "../../src/composition/bindings.ts";
import type { CertificateRepository } from "../../src/modules/certificate/ports/certificate_repository.ts";
import type { PracticeRepository } from "../../src/modules/practice/ports/practice_repository.ts";
import {
  emptyStudy,
  type Study,
  type Edition,
  type Settings,
} from "../../src/modules/domain.ts";
import { readDocument } from "../../src/contracts/document.ts";
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const bank: Edition = {
  ...readDocument(read("data/templates/certificate.template.json")),
  version: 1,
};
const learner = { id: "1", email: "student@example.com", admin: false };
const settings: Settings = {
  mode: "all",
  from: 1,
  to: 2,
  count: 1,
  shuffle: false,
};
test("Learner permission, owner isolation, versioned review and duplicate submit", async () => {
  const studies: Record<string, Record<string, Study>> = {};
  const versions = [bank];
  const fake: CertificateRepository & PracticeRepository = {
    catalog: async () => [{ ...bank, ids: [1, 2] }],
    edition: async (_, v) => (v ? versions[v - 1] : versions.at(-1)),
    publish: async (data, v) => {
      versions.push({ ...data, version: v + 1 });
    },
    studies: async (owner) => structuredClone(studies[owner] ?? {}),
    save: async (owner, id, s) => {
      studies[owner] = { [id]: structuredClone(s) };
    },
  };
  const db = {
    ...bindings({} as NonNullable<Parameters<typeof bindings>[0]>),
    cert: fake,
    practice: fake,
  };
  const id = bank.id;
  await assert.rejects(execute(db, learner, { op: "admin", id }));
  await assert.rejects(
    execute(db, learner, { op: "publish", version: 1, bank }),
  );
  const start = await execute(db, learner, {
    op: "start",
    id,
    revision: 0,
    settings,
  });
  const runId = start.study!.runs[0].id;
  const attempt = {
    op: "answer" as const,
    id,
    revision: 1,
    index: 0,
    runId,
    sel: ["B"],
  };
  const other = { ...learner, id: "2" };
  await assert.rejects(execute(db, other, attempt));
  await execute(
    db,
    { ...learner, admin: true },
    {
      op: "publish",
      version: 1,
      bank: { ...bank, questions: bank.questions.slice(1) },
    },
  );
  const result = await execute(db, learner, attempt);
  assert.equal(result.study!.last[1], true);
  await assert.rejects(execute(db, learner, attempt));
  await assert.rejects(execute(db, learner, { ...attempt, revision: 2 }));
  assert.deepEqual(
    (await execute(db, other, { op: "list" })).courses![0].study,
    emptyStudy(),
  );
});
