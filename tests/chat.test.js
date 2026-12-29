import assert from "node:assert/strict";
import { test } from "node:test";
import { brief, marketing } from "./helpers.js";
import { readMessage } from "../lib/chat.js";
import { approvePlan, createPlan, present } from "../lib/planner.js";

const today = new Date("2026-12-30T12:00:00Z");

test("the example sentence becomes a brief that waits for confirmation", () => {
  const { action } = readMessage("Plan a webinar for the Online MBA on Jan 14 with $4,000", null, today);
  assert.equal(action.type, "create");
  assert.equal(action.brief.eventType, "Webinar");
  assert.equal(action.brief.program, "Online MBA");
  assert.equal(action.brief.date, "2027-01-14");
  assert.equal(action.brief.budget, 4000);
});

test("missing details are asked for, not guessed", () => {
  const { text, action } = readMessage("Plan a webinar", null, today);
  assert.equal(action, null);
  assert.match(text, /program.*date.*budget/);
});

test("chat only proposes: it changes nothing and can't offer an early launch", async () => {
  const plan = createPlan(brief, marketing);
  await approvePlan(plan, marketing);
  const before = structuredClone(plan);

  assert.equal(readMessage("approve linkedin", present(plan)).action.assetId, "linkedin");
  assert.equal(readMessage("launch everything", present(plan)).action, null);
  assert.deepEqual(plan, before);
});

test("dates, budgets and goals are understood the way people write them", () => {
  const read = (end) => readMessage(`Plan a webinar for the Online MBA ${end}`, null, today).action?.brief;
  for (const date of ["Jan 14", "Jan 14th", "January 14", "14 Jan", "14th of January", "2027-01-14"]) assert.equal(read(`on ${date} with $4,000`)?.date, "2027-01-14", date);
  for (const date of ["Jan 14, 2028", "14 January 2028"]) assert.equal(read(`on ${date} with $4,000`)?.date, "2028-01-14", date);
  for (const [money, budget] of [["$4k", 4000], ["$4.5K", 4500], ["$ 12,000", 12000]]) assert.equal(read(`on Jan 14 with ${money}`)?.budget, budget, money);
  assert.equal(read("on Jan 14 with $4,000 for 1,000 registrations").goal, 1000);
});

test("asking for the plan's status is not read as a new plan", () => {
  const plan = present(createPlan(brief, marketing));
  assert.match(readMessage("plan status", plan).text, /Waiting for plan approval/);
});

test("budgets can be written in thousands, millions or dollars", () => {
  const budgetOf = (words) => readMessage(`Plan a webinar for the Online MBA on Jan 14 with ${words}`, null, today).action.brief.budget;
  assert.equal(budgetOf("$4 thousand"), 4000);
  assert.equal(budgetOf("$1.5 million"), 1500000);
  assert.equal(budgetOf("a budget of 4,000 dollars"), 4000);
});
