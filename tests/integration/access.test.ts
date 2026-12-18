import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execute } from "../../src/composition/container.ts";
import { bindings } from "../../src/composition/bindings.ts";
import type { CertificateRepository } from "../../src/modules/certificate/ports/certificate_repository.ts";
import type { PracticeRepository } from "../../src/modules/practice/ports/practice_repository.ts";
import {
  emptyStudy,
  emptyJournal,
  modes,
  type Mode,
  type Study,
  type Edition,
  type Settings,
} from "../../src/modules/domain.ts";
import { readDocument } from "../../src/contracts/document.ts";
import { command } from "../../src/contracts/input.ts";
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const bank: Edition = {
  ...readDocument(read("data/templates/certificate.template.json")),
  version: 1,
};
const learner = { id: "1", email: "student@example.com", admin: false };
const settings: Settings = {
  mode: "all",
  feedback: "immediate",
  from: 1,
  to: 2,
  count: 1,
  shuffle: false,
};
function fixture() {
  const studies: Record<string, Record<string, Study>> = {};
  const versions = [bank];
  const fake: CertificateRepository & PracticeRepository = {
    catalog: async () => [{ ...bank, ids: [1, 2] }],
    edition: async (_, v) => (v ? versions[v - 1] : versions.at(-1)),
    publish: async (data, v) => {
      versions.push({ ...data, version: v + 1 });
    },
    studies: async (owner) => structuredClone(studies[owner] ?? {}),
    deleteHistory: async () => {
      throw Error("Unexpected deletion");
    },
    save: async (owner, id, s) => {
      studies[owner] = { [id]: structuredClone(s) };
    },
  };
  const base = bindings({} as NonNullable<Parameters<typeof bindings>[0]>);
  let size = 20;
  return {
    ...base,
    cert: fake,
    practice: fake,
    user: {
      ...base.user,
      pageSize: async () => size,
      setPageSize: async (value: number) => {
        size = value;
      },
    },
  };
}
test("Learner permission, owner isolation, versioned review and duplicate submit", async () => {
  const db = fixture();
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

test("Deferred range saves choices and flags, revealing grades only on submission", async () => {
  const db = fixture();
  const id = bank.id;
  const start = await execute(db, learner, {
    op: "start",
    id,
    revision: 0,
    settings: { ...settings, mode: "range", feedback: "deferred" },
  });
  const cursor = { id, runId: start.study!.runs[0].id, index: 0 };
  await execute(db, learner, { op: "flag", ...cursor, revision: 1 });
  const first = await execute(db, learner, {
    op: "answer",
    ...cursor,
    sel: ["A"],
    revision: 2,
  });
  assert.equal(first.question!.n, 2);
  const saved = (await execute(db, learner, { op: "list" })).courses![0].study;
  assert.deepEqual(saved.last, {});
  assert.deepEqual(saved.runs[0].flags, [1]);
  assert.deepEqual(saved.runs[0].pending, { 1: ["A"] });
  assert.deepEqual(saved.runs[0].answers, {});
  const review = await execute(db, learner, {
    op: "move",
    ...cursor,
    revision: 3,
  });
  assert.equal(review.question!.solution, undefined);
  await execute(db, learner, {
    op: "answer",
    ...cursor,
    sel: ["B"],
    revision: 4,
  });
  const last = await execute(db, learner, {
    op: "answer",
    ...cursor,
    index: 1,
    sel: ["C", "A"],
    revision: 5,
  });
  assert.equal(last.study!.runs[0].index, 1);
  assert.equal(last.question!.solution, undefined);
  const finish = await execute(db, learner, {
    op: "finish",
    ...cursor,
    index: 1,
    revision: 6,
  });
  assert.deepEqual(finish.study!.last, { 1: true, 2: true });
  assert.deepEqual(finish.study!.runs[0].pending, {});
  assert.deepEqual(finish.question!.solution?.answer, bank.questions[1].answer);
  await assert.rejects(
    execute(db, learner, { op: "flag", ...cursor, revision: 7 }),
  );
});

test("All groups support both feedback timings across reload and review", async () => {
  for (const mode of Object.keys(modes) as Mode[]) {
    for (const feedback of ["immediate", "deferred"] as const) {
      const db = fixture(),
        id = bank.id;
      const initial = emptyStudy();
      if (mode === "wrong") initial.last[1] = false;
      if (mode === "marked")
        initial.entries[1] = { ...emptyJournal(), marked: true };
      await db.practice.save(learner.id, id, initial);
      const start = await execute(db, learner, {
        op: "start",
        id,
        revision: 0,
        settings: { ...settings, mode, feedback },
      });
      const run = start.study!.runs[0];
      assert.equal(run.feedback, feedback);
      assert.equal(run.mode, mode);
      assert.equal(start.question!.solution, undefined);
      const cursor = { id, runId: run.id, index: 0 };
      const q = bank.questions.find((q) => q.n === run.order[0])!;
      const reply = await execute(db, learner, {
        op: "answer",
        ...cursor,
        sel: q.answer,
        revision: 1,
      });
      const saved = await execute(db, learner, { op: "show", ...cursor });
      if (feedback === "immediate") {
        assert.deepEqual(reply.question!.solution, q);
        assert.deepEqual(saved.question!.solution, q);
        assert.equal(saved.study!.last[q.n], true);
      } else {
        assert.equal(reply.question!.solution, undefined);
        assert.equal(saved.question!.solution, undefined);
        assert.deepEqual(saved.study!.last, initial.last);
        assert.deepEqual(saved.study!.runs[0].answers, {});
      }
      const result = await execute(db, learner, {
        op: "finish",
        ...cursor,
        revision: 2,
      });
      assert.deepEqual(result.question!.solution, q);
      assert.equal(result.study!.last[q.n], true);
      if (run.order.length > 1) {
        const skipped = await execute(db, learner, {
          op: "show",
          ...cursor,
          index: 1,
        });
        assert.deepEqual(skipped.question!.solution, bank.questions[1]);
        assert.equal(skipped.study!.last[run.order[1]], undefined);
      }
    }
  }
});

test("Legacy starts keep their timing, unknown feedback is rejected", () => {
  const start = (mode: string, feedback?: string) =>
    command.parse({
      op: "start",
      id: bank.id,
      revision: 0,
      settings: { ...settings, mode, feedback },
    });
  assert.deepEqual(start("continuous"), start("all", "deferred"));
  assert.deepEqual(start("random"), start("random", "immediate"));
  assert.throws(() => start("range", "invalid"));
});

test("Only admins can change page size, and cannot restore or demote a published edition", async () => {
  const db = fixture(),
    admin = { ...learner, admin: true };
  const change = { op: "pageSize" as const, pageSize: 7 };
  await assert.rejects(execute(db, learner, change));
  await execute(db, admin, change);
  assert.equal((await execute(db, learner, { op: "list" })).pageSize, 7);
  for (const pageSize of [0, 1.5, 101])
    assert.equal(command.safeParse({ ...change, pageSize }).success, false);
  assert.equal(
    command.safeParse({ op: "admin", id: bank.id, version: 1 }).success,
    false,
  );
  assert.equal(
    command.safeParse({ op: "deleteHistory", id: bank.id, revision: 1 })
      .success,
    false,
  );
  await assert.rejects(
    execute(db, admin, {
      op: "publish",
      version: 1,
      bank: { ...bank, isPublished: false },
    }),
  );
});
