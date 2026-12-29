import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { brief, marketing } from "./helpers.js";
import { approveAsset, approvePlan, createPlan } from "../lib/planner.js";

const geminiFinds = (promises) =>
  Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ promises }) }] } }] });

// The plan is made without a key, so its copy comes from the templates.
async function draftedPlanWithKey(answer) {
  const plan = createPlan(brief, marketing);
  await approvePlan(plan, marketing);
  process.env.GEMINI_API_KEY = "test";
  mock.method(globalThis, "fetch", async () => answer());
  return plan;
}

afterEach(() => {
  mock.restoreAll();
  delete process.env.GEMINI_API_KEY;
});

test("a promise found only by the AI check blocks approval", async () => {
  const plan = await draftedPlanWithKey(() => geminiFinds(["your dream career awaits"]));
  await assert.rejects(approveAsset(plan, "google", marketing), (error) => error.status === 422 && /dream career/.test(error.issues[0]));
});

test("approval goes through when the AI check finds nothing, or is down", async () => {
  mock.method(console, "error", () => {});
  for (const answer of [() => geminiFinds([]), () => new Response("busy", { status: 503 })]) {
    const plan = await draftedPlanWithKey(answer);
    await approveAsset(plan, "google", marketing);
    assert.equal(plan.assets.find((asset) => asset.id === "google").status, "approved");
    delete process.env.GEMINI_API_KEY;
  }
});
