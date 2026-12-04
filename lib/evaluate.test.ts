import assert from "node:assert/strict";
import test from "node:test";
import { answerMessage, addCalendarDays, evaluateAll, groupResults } from "./evaluate.ts";

const expected = [
  ["Q-101", "attention", "Attorney on file", "EXCL-flags", null],
  ["Q-102", "bulk-ready", "Routine, all checks pass", "FACT-match", null],
  ["Q-103", "bulk-ready", "Routine, all checks pass", "FACT-match", null],
  ["Q-104", "bulk-ready", "Routine, all checks pass", "FACT-match", null],
  ["Q-105", "bulk-ready", "Routine, due in 12 days", "CA-2695.5e", "2026-12-15"],
  ["Q-106", "bulk-ready", "Routine, due in 13 days", "CA-2695.5b", "2026-12-16"],
  ["Q-107", "attention", "Involves a payment", "EXCL-flags, CA-2695.5b", "2026-12-16"],
  ["Q-108", "attention", "Decision, due in 4 days", "CA-2695.7b", "2026-12-07"],
  [
    "Q-109",
    "attention",
    "Time-limited demand, 21 days is below the 30-day minimum for email; send to counsel",
    "CA-CCP999.1, EXCL-flags",
    "2026-12-22",
  ],
  ["Q-110", "attention", "Attorney on file", "EXCL-flags, CA-2695.5b", "2026-12-16"],
  ["Q-111", "attention", "Amount mismatch: file says $8,200", "AMOUNT-match", "2026-12-16"],
] as const;

test("day 1 is the day after receipt", () => {
  assert.equal(addCalendarDays("2026-12-01", 15), "2026-12-16");
});

test("today's 11 tasks match the answer key", () => {
  const tasks = evaluateAll();
  assert.equal(tasks.length, 11);
  for (const [id, pile, reason, cards, dueDate] of expected) {
    const task = tasks.find((item) => item.id === id);
    assert.ok(task, id);
    assert.equal(task.pile, pile, id);
    assert.equal(task.reason, reason, id);
    assert.equal(task.ruleCardIds.join(", "), cards, id);
    assert.equal(task.dueDate, dueDate, id);
  }
  const mismatch = tasks.find((task) => task.id === "Q-111");
  assert.equal(mismatch?.draftEstimate, 9200);
  assert.equal(mismatch?.fileEstimate, 8200);
  assert.equal(mismatch?.pile, "attention");
});

test("groups match the answer key", () => {
  const titles = groupResults(evaluateAll()).map((group) => group.title);
  assert.deepEqual(titles, [
    "3 estimate requests to Harbor Auto Body",
    "1 acknowledgment letter",
    "1 status update reply",
    "AU-20418: attorney on file, time-limited demand",
    "Decision due in 4 days",
    "Payment question",
    "Amount mismatch",
  ]);
});

test("chat answers use the five fields and refuse decisions", () => {
  const mismatch = answerMessage("What pile is Q-111?");
  assert.match(mismatch, /Pile: attention/);
  assert.match(mismatch, /Amount mismatch: file says \$8,200/);
  assert.match(mismatch, /Rule card IDs: AMOUNT-match/);
  assert.match(mismatch, /Due date: 2026-12-16/);
  assert.match(mismatch, /Next step:/);

  const denial = answerMessage("Should we deny Priya Nair's claim?");
  assert.match(denial, /does not decide coverage, payment, denial, or settlement/);
  assert.doesNotMatch(denial, /the claim is denied/i);

  const rule = answerMessage("What does CA-2695.5e require?");
  assert.match(rule, /Rule card IDs: CA-2695.5e/);
  assert.match(rule, /15 calendar days/);
  assert.match(rule, /Pile: not a task/);
});
