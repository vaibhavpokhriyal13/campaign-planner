import assert from "node:assert/strict";
import { test } from "node:test";
import { brief, marketing } from "./helpers.js";
import { AUDIENCES, CHANNELS } from "../lib/catalog.js";
import { approveAsset, approvePlan, createPlan, editAsset, editBrief, launch, pause, regenerateAsset, sendToSenior, splitBudget, updateOption } from "../lib/planner.js";
import { estimate, recommend, splitForMostSignUps, totals } from "../lib/rules/recommend.js";

async function draftedPlan() {
  const plan = createPlan(brief, marketing);
  await approvePlan(plan, marketing);
  return plan;
}

async function approveEverything(plan) {
  for (const asset of plan.assets) if (asset.status !== "approved") await approveAsset(plan, asset.id, marketing);
}

test("every brief gets 4 to 6 options that spend the budget, but nothing past the sign-up limits", () => {
  for (const audience of AUDIENCES)
    for (let budget = 100; budget <= 30000; budget += 130) {
      const options = recommend({ ...brief, audience, budget });
      assert.ok(options.length >= 4 && options.length <= 6);
      const useful = (option) => option.costPerRegistration * option.maxRegistrations;
      for (const option of options) assert.ok(option.budget > 0 && option.budget <= useful(option));
      const mostUseful = options.reduce((sum, option) => sum + useful(option), 0);
      assert.equal(totals(options).budget, Math.min(budget, mostUseful));
    }
});

test("a channel that needs a bigger budget is left out of a small plan", () => {
  const options = recommend({ ...brief, budget: 1000 });
  assert.ok(!options.some((option) => option.channel === "linkedin"));
  for (const option of options) assert.ok(option.budget >= CHANNELS[option.channel].minimum);
});

test("only selected options count toward the total", () => {
  const options = [
    { selected: true, budget: 100, costPerRegistration: 30, maxRegistrations: 50 },
    { selected: false, budget: 500, costPerRegistration: 10, maxRegistrations: 50 },
  ];
  assert.deepEqual(totals(options), { budget: 100, registrations: 3 });
});

test("a brief with a past date or bad numbers is refused", () => {
  assert.throws(() => createPlan({ ...brief, date: "2020-01-01" }, marketing), { status: 400 });
  assert.throws(() => createPlan({ ...brief, goal: 0, budget: -5 }, marketing), (error) => error.issues.length === 2);
});

test("a plan over budget, or with nothing selected, can't be approved", async () => {
  const over = createPlan(brief, marketing);
  updateOption(over, "email", { budget: 5000 }, marketing);
  await assert.rejects(approvePlan(over, marketing), { status: 422 });

  const empty = createPlan(brief, marketing);
  for (const option of empty.options) updateOption(empty, option.channel, { selected: false }, marketing);
  await assert.rejects(approvePlan(empty, marketing), { status: 422 });
  assert.equal(empty.assets.length, 0);
});

test("drafts are made only for selected channels, plus one landing page and one form", async () => {
  const plan = createPlan(brief, marketing);
  updateOption(plan, "meta", { selected: false }, marketing);
  await approvePlan(plan, marketing);
  const ids = plan.assets.map((asset) => asset.id);
  assert.ok(!ids.includes("meta"));
  assert.equal(plan.assets.filter((asset) => asset.kind === "landing").length, 1);
  assert.equal(plan.assets.filter((asset) => asset.kind === "form").length, 1);
});

test("the budget is locked once the plan is approved", async () => {
  const plan = await draftedPlan();
  assert.throws(() => updateOption(plan, "email", { budget: 1 }, marketing), { status: 409 });
});

test("an asset that fails a check can be saved but not approved", async () => {
  const plan = await draftedPlan();
  const google = plan.assets.find((asset) => asset.id === "google");
  editAsset(plan, "google", { ...google.content, headline1: "Guaranteed admission" }, marketing);
  await assert.rejects(approveAsset(plan, "google", marketing), { status: 422 });
  assert.equal(google.status, "draft");
});

test("editing or regenerating an approved asset removes its approval", async () => {
  const plan = await draftedPlan();
  const google = plan.assets.find((asset) => asset.id === "google");
  const firstCopy = google.content;

  await approveAsset(plan, "google", marketing);
  editAsset(plan, "google", { ...google.content, headline1: "A new headline" }, marketing);
  assert.equal(google.status, "draft");

  await approveAsset(plan, "google", marketing);
  await regenerateAsset(plan, "google", marketing);
  assert.equal(google.status, "draft");
  assert.notDeepEqual(google.content, firstCopy);
});

test("launch needs every asset approved and a confirmation, and happens once", async () => {
  const plan = await draftedPlan();
  assert.throws(() => launch(plan, true, marketing), { status: 422 });

  await approveEverything(plan);
  assert.throws(() => launch(plan, undefined, marketing), { status: 400 });
  launch(plan, true, marketing);
  assert.equal(plan.status, "launched");
  assert.equal(plan.live.length, plan.assets.length);

  assert.throws(() => launch(plan, true, marketing), { status: 409 });
  assert.throws(() => editAsset(plan, "form", {}, marketing), { status: 409 });
});

test("launch is blocked once the event date has passed", async () => {
  const plan = await draftedPlan();
  await approveEverything(plan);
  assert.throws(() => launch(plan, true, marketing, new Date("2100-01-01")), { status: 422 });
});

test("approvals, edits and the launch are logged with user, time and action", async () => {
  const plan = await draftedPlan();
  editAsset(plan, "email", plan.assets.find((asset) => asset.id === "email").content, marketing);
  await approveEverything(plan);
  launch(plan, true, marketing);

  const actions = plan.audit.map((entry) => entry.action);
  for (const action of ["Approved plan", "Edited asset", "Approved asset", "Launched campaigns"]) assert.ok(actions.includes(action));
  assert.equal(actions.filter((action) => action === "Approved asset").length, plan.assets.length);
  for (const entry of plan.audit) {
    assert.equal(entry.user, marketing.email);
    assert.ok(!Number.isNaN(Date.parse(entry.at)));
  }
});

test("editing the brief keeps the budgets unless the channels depend on the change", () => {
  const plan = createPlan(brief, marketing);
  updateOption(plan, "email", { budget: 10 }, marketing);
  const emailBudget = () => plan.options.find((option) => option.channel === "email").budget;

  editBrief(plan, { ...brief, title: "A better title", goal: 50 }, marketing);
  assert.equal(plan.brief.goal, 50);
  assert.equal(emailBudget(), 10);

  editBrief(plan, { ...brief, budget: 8000 }, marketing);
  assert.equal(totals(plan.options).budget, 8000);
  assert.notEqual(emailBudget(), 10);
});

test("a bad brief edit changes nothing, and an approved brief is locked", async () => {
  const plan = createPlan(brief, marketing);
  assert.throws(() => editBrief(plan, { ...brief, goal: 0 }, marketing), { status: 400 });
  assert.equal(plan.brief.goal, brief.goal);

  await approvePlan(plan, marketing);
  assert.throws(() => editBrief(plan, brief, marketing), { status: 409 });
});

test("sending to a senior is logged but approves nothing", async () => {
  const plan = createPlan(brief, marketing);
  sendToSenior(plan, marketing);
  assert.equal(plan.status, "planning");
  assert.match(plan.audit.at(-1).action, /Sent to senior/);
});

test("a live campaign can be paused, corrected, approved again and relaunched", async () => {
  const plan = await draftedPlan();
  assert.throws(() => pause(plan, marketing), { status: 409 });
  await approveEverything(plan);
  launch(plan, true, marketing);

  pause(plan, marketing);
  const google = plan.assets.find((asset) => asset.id === "google");
  editAsset(plan, "google", { ...google.content, headline1: "Corrected headline" }, marketing);
  assert.throws(() => launch(plan, true, marketing), { status: 422 });

  await approveAsset(plan, "google", marketing);
  launch(plan, true, marketing);
  assert.equal(plan.status, "launched");
  assert.equal(plan.audit.at(-1).action, "Relaunched campaigns");
});

test("a channel never promises more sign-ups than its limit", () => {
  const email = { selected: true, budget: 4000, costPerRegistration: 8, maxRegistrations: 50 };
  assert.equal(estimate(email), 50);
  assert.equal(estimate({ ...email, budget: 80 }), 10);
});

test("the most sign-ups split beats every other split of a small budget", () => {
  const options = [
    { channel: "a", selected: true, costPerRegistration: 7, maxRegistrations: 3 },
    { channel: "b", selected: true, costPerRegistration: 3, maxRegistrations: 4 },
    { channel: "c", selected: true, costPerRegistration: 5, maxRegistrations: 2 },
  ];
  for (let budget = 3; budget <= 50; budget += 1) {
    let best = 0;
    for (let a = 0; a <= 3; a += 1)
      for (let b = 0; b <= 4; b += 1)
        for (let c = 0; c <= 2; c += 1) if (a * 7 + b * 3 + c * 5 <= budget) best = Math.max(best, a + b + c);
    const result = totals(splitForMostSignUps(options, budget));
    assert.equal(result.registrations, best);
    assert.ok(result.budget <= budget);
  }
});

test("splitting uses only selected channels, can be undone, and stops after approval", async () => {
  const plan = createPlan(brief, marketing);
  const original = structuredClone(plan.options);
  updateOption(plan, "email", { selected: false }, marketing);

  splitBudget(plan, "signups", marketing);
  assert.equal(plan.options.find((option) => option.channel === "email").selected, false);
  assert.ok(totals(plan.options).registrations > totals(original.filter((option) => option.channel !== "email")).registrations);

  splitBudget(plan, "fit", marketing);
  assert.deepEqual(plan.options, original);
  assert.throws(() => splitBudget(plan, "magic", marketing), { status: 400 });

  await approvePlan(plan, marketing);
  assert.throws(() => splitBudget(plan, "signups", marketing), { status: 409 });
});

test("costs with cents don't lose a sign-up to rounding", () => {
  for (let cents = 100; cents <= 9900; cents += 1)
    for (const signUps of [3, 7, 50]) {
      const option = { channel: "a", selected: true, costPerRegistration: cents / 100, maxRegistrations: signUps };
      const [split] = splitForMostSignUps([option], 1000000);
      assert.equal(estimate(split), signUps);
    }
});
