import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import jwt from "jsonwebtoken";
import { advisor, brief, call, marketing } from "./helpers.js";
import * as chat from "../app/api/chat/route.js";
import * as plans from "../app/api/plans/route.js";
import * as plan from "../app/api/plans/[id]/route.js";
import * as option from "../app/api/plans/[id]/options/[channel]/route.js";
import * as planApproval from "../app/api/plans/[id]/approve/route.js";
import * as planPause from "../app/api/plans/[id]/pause/route.js";
import * as planSend from "../app/api/plans/[id]/send/route.js";
import * as planSplit from "../app/api/plans/[id]/split/route.js";
import * as planLaunch from "../app/api/plans/[id]/launch/route.js";
import * as asset from "../app/api/plans/[id]/assets/[assetId]/route.js";
import * as assetApproval from "../app/api/plans/[id]/assets/[assetId]/approve/route.js";
import * as assetRegeneration from "../app/api/plans/[id]/assets/[assetId]/regenerate/route.js";

const plannerRoutes = {
  "list plans": plans.GET,
  "create plan": plans.POST,
  "read plan": plan.GET,
  "edit brief": plan.PATCH,
  "send to senior": planSend.POST,
  pause: planPause.POST,
  "split budget": planSplit.POST,
  "edit option": option.PATCH,
  "approve plan": planApproval.POST,
  "edit asset": asset.PATCH,
  "approve asset": assetApproval.POST,
  "regenerate asset": assetRegeneration.POST,
  launch: planLaunch.POST,
  chat: chat.POST,
};

test("an Admissions advisor gets 403 from every planner route, and a visitor gets 401", async () => {
  for (const [name, handler] of Object.entries(plannerRoutes)) {
    assert.equal((await call(handler, { user: advisor, body: brief })).status, 403, name);
    assert.equal((await call(handler, { body: brief })).status, 401, name);
  }
});

test("a session signed with another key is refused", async () => {
  const forged = jwt.sign({ email: marketing.email }, "not-our-secret");
  assert.equal((await call(plans.GET, { cookie: `session=${forged}` })).status, 401);
});

test("the full flow works through the API and is saved to disk", async () => {
  let { data } = await call(plans.POST, { user: marketing, body: brief });
  const params = { id: data.id };
  const step = async (handler, body = {}, extra = {}) => {
    const result = await call(handler, { user: marketing, params: { ...params, ...extra }, body: { version: data.version, ...body } });
    assert.equal(result.status, 200, JSON.stringify(result.data));
    data = result.data;
  };

  await step(planApproval.POST);
  const early = await call(planLaunch.POST, { user: marketing, params, body: { version: data.version, confirm: true } });
  assert.equal(early.status, 422);

  for (const { id } of data.assets) await step(assetApproval.POST, {}, { assetId: id });
  await step(planLaunch.POST, { confirm: true });

  const saved = JSON.parse(readFileSync(process.env.DATA_FILE, "utf8"))[data.id];
  assert.equal(saved.status, "launched");
  assert.equal(saved.audit.at(-1).action, "Launched campaigns");
});

test("approving an outdated version is refused, so nobody approves text they have not seen", async () => {
  const { data: created } = await call(plans.POST, { user: marketing, body: brief });
  const params = { id: created.id };
  const { data: drafted } = await call(planApproval.POST, { user: marketing, params, body: { version: created.version } });

  const edit = { version: drafted.version, content: { ...drafted.assets.find((item) => item.id === "google").content, headline1: "Changed" } };
  const google = { ...params, assetId: "google" };
  assert.equal((await call(asset.PATCH, { user: marketing, params: google, body: edit })).status, 200);
  assert.equal((await call(assetApproval.POST, { user: marketing, params: google, body: { version: drafted.version } })).status, 409);
});

test("two saves at the same moment can't both win", async () => {
  const { data: created } = await call(plans.POST, { user: marketing, body: brief });
  const change = (budget) => call(option.PATCH, { user: marketing, params: { id: created.id, channel: "email" }, body: { version: created.version, budget } });
  const results = await Promise.all([change(10), change(20)]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
});
