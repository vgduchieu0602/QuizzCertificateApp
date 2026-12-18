import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  emptyStudy,
  emptyJournal,
  orderFor,
  grade,
  keywordRanges,
  reveal,
  validStroke,
  type Edition,
  type Settings,
} from "../../src/modules/domain.ts";
import { parseBank } from "../../src/contracts/input.ts";
import { readDocument, documentOf } from "../../src/contracts/document.ts";
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const bank: Edition = {
  ...readDocument(read("data/templates/certificate.template.json")),
  version: 1,
};

const settings: Settings = {
  mode: "all",
  from: 1,
  to: 2,
  count: 1,
  shuffle: false,
};
test("SAAC03 imports without losing any question or option content", () => {
  const original = read("data/certificates/SAAC03.json"),
    saa = readDocument(original);
  assert.equal(saa.questions.length, 387);
  assert.equal(saa.questions.flatMap((q) => q.options).length, 1558);
  assert.deepEqual(documentOf(saa), original);
});
test("The seven modes work with nonsequential IDs", () => {
  const ids = [3, 17, 12, 9],
    s = emptyStudy();
  s.last = { 3: true, 17: false };
  s.entries[12] = { ...emptyJournal(), marked: true };
  const run = (mode: Settings["mode"]) =>
    orderFor(ids, s, { ...settings, mode });
  assert.deepEqual(run("all"), ids);
  assert.deepEqual(run("continuous"), ids);
  assert.deepEqual(run("range"), [3, 17]);
  assert.deepEqual(run("todo"), [12, 9]);
  assert.deepEqual(run("marked"), [12]);
  assert.deepEqual(run("wrong"), [17]);
  assert.equal(run("random").length, 1);
  assert.throws(() =>
    orderFor(ids, s, { ...settings, mode: "range", from: 3, to: 1 }),
  );
});
test("Keyword occurrence, private highlights and reveal only after grading", () => {
  const q = { ...bank.questions[1], keywords: ["Chọn"] };
  assert.equal(grade(q, ["C", "A"]).ok, true);
  assert.equal(grade(q, ["A", "B"]).ok, false);
  assert.throws(() => grade(q, ["C", "C"]));
  assert.equal(JSON.stringify(reveal(q)).includes("keywords"), false);
  assert.equal(reveal(q, grade(q, ["C", "A"])).solution, q);
  assert.deepEqual(
    keywordRanges("a b a", [{ text: "a", occurrence: 2, kind: "incorrect" }]),
    [{ start: 4, end: 5, color: "incorrect" }],
  );
  assert.equal(
    validStroke(q, { field: "stem", start: 0, end: 4, quote: "Chọn" }),
    true,
  );
  assert.equal(
    validStroke(q, { field: "stem", start: 0, end: 4, quote: "khác" }),
    false,
  );
});
test("Reject duplicate IDs, unknown answers and misspelled keywords", () => {
  const q = bank.questions[0];
  assert.throws(() => parseBank({ ...bank, questions: [q, q] }));
  assert.throws(() =>
    parseBank({ ...bank, questions: [{ ...q, answer: ["Z"] }] }),
  );
  assert.throws(() =>
    parseBank({ ...bank, questions: [{ ...q, keywords: ["missing"] }] }),
  );
});
