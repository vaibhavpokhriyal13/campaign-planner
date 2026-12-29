// The planner's workflow. Every rule about what may happen, and when, is here.
// Each function changes the plan it is given and adds an audit entry, or throws an
// AppError. The API saves the plan only if nothing was thrown, so a change and its
// audit entry are always saved together.
//
//   planning --approvePlan--> drafting --launch--> launched
//                                         launched --pause--> paused --launch--> launched

import { CHANNELS, FORM_FIELD_TYPES, SENIOR, textFieldsFor } from "./catalog.js";
import { isInPast } from "./dates.js";
import { AppError } from "./errors.js";
import { dollars } from "./money.js";
import { defaultForm, generateCopy } from "./generators/index.js";
import { findPromisesWithAi } from "./rules/ai-check.js";
import { checkAsset } from "./rules/checks.js";
import { parseBrief } from "./rules/brief.js";
import { recommend, splitForMostSignUps, totals } from "./rules/recommend.js";

export function createPlan(input, user) {
  const brief = parseBrief(input);
  const plan = {
    id: crypto.randomUUID(),
    version: 1,
    status: "planning",
    createdAt: new Date().toISOString(),
    brief,
    options: recommend(brief),
    assets: [],
    live: [],
    audit: [],
  };
  log(plan, user, "Created plan", brief.title);
  return plan;
}

export function editBrief(plan, input, user) {
  requireStatus(plan, "planning", "The plan is approved, so its brief is locked.");
  const old = plan.brief;
  plan.brief = parseBrief(input);

  // Only these fields decide the channels. Changing the title, date or goal keeps the budgets as they are.
  const changesChannels = ["program", "audience", "budget"].some((field) => plan.brief[field] !== old[field]);
  if (changesChannels) plan.options = recommend(plan.brief);
  log(plan, user, "Edited brief", plan.brief.title + (changesChannels ? " (new recommendations)" : ""));
}

// Simulated: it records that the plan was sent, but no message leaves the app.
// It never blocks anything, because Marketing has full access.
export function sendToSenior(plan, user) {
  if (plan.status === "launched") throw new AppError(409, "These campaigns are already live.");
  plan.sentToSenior = { name: SENIOR.name, at: new Date().toISOString() };
  log(plan, user, "Sent to senior (demo)", `${SENIOR.name}, ${SENIOR.title}`);
}

export function updateOption(plan, channel, changes, user) {
  requireStatus(plan, "planning", "The plan is approved, so its budget is locked.");
  const option = plan.options.find((item) => item.channel === channel);
  if (!option) throw new AppError(404, "This plan has no such channel.");

  const updated = { ...option };
  if ("selected" in changes) updated.selected = changes.selected === true;
  if ("budget" in changes) updated.budget = changes.budget;
  if ("costPerRegistration" in changes) updated.costPerRegistration = changes.costPerRegistration;
  if ("maxRegistrations" in changes) updated.maxRegistrations = changes.maxRegistrations;

  if (!Number.isInteger(updated.budget) || updated.budget < 0 || updated.budget > 1000000)
    throw new AppError(400, "Budget must be whole dollars, 0 or more.");
  if (!Number.isFinite(updated.costPerRegistration) || updated.costPerRegistration < 1 || updated.costPerRegistration > 10000)
    throw new AppError(400, "Cost per registration must be at least $1.");
  if (!Number.isInteger(updated.maxRegistrations) || updated.maxRegistrations < 1 || updated.maxRegistrations > 1000000)
    throw new AppError(400, "The sign-up limit must be a whole number, 1 or more.");

  Object.assign(option, updated);
  const state = option.selected ? "selected" : "not selected";
  log(plan, user, "Edited option", `${CHANNELS[channel].name}: ${dollars(option.budget)}, ${dollars(option.costPerRegistration)} per registration, at most ${option.maxRegistrations}, ${state}`);
}

// "fit" goes back to the original recommendation. "signups" ignores fit and buys the cheapest sign-ups first.
export function splitBudget(plan, strategy, user) {
  requireStatus(plan, "planning", "The plan is approved, so its budget is locked.");
  if (strategy === "fit") {
    plan.options = recommend(plan.brief);
  } else if (strategy === "signups") {
    if (!plan.options.some((option) => option.selected)) throw new AppError(422, "Select at least one channel first.");
    plan.options = splitForMostSignUps(plan.options, plan.brief.budget);
  } else {
    throw new AppError(400, "Unknown way to split the budget.");
  }
  const { budget, registrations } = totals(plan.options);
  log(plan, user, "Split budget", `${strategy === "fit" ? "Best audience fit" : "Most sign-ups"}: ${dollars(budget)}, about ${registrations} registrations`);
}

export async function approvePlan(plan, user) {
  requireStatus(plan, "planning", "This plan is already approved.");
  const selected = plan.options.filter((option) => option.selected);
  const { budget, registrations } = totals(plan.options);

  const issues = [];
  if (!selected.length) issues.push("Select at least one channel.");
  if (budget > plan.brief.budget) issues.push(`The selected channels cost ${dollars(budget)}, over the ${dollars(plan.brief.budget)} budget.`);
  if (selected.some((option) => option.budget === 0)) issues.push("Give every selected channel a budget, or unselect it.");
  if (issues.length) throw new AppError(422, "The plan can't be approved yet.", issues);

  const requests = [
    ...selected.map((option) => ({ kind: "ad", channel: option.channel })),
    { kind: "landing", channel: null },
  ];
  plan.assets = await Promise.all(
    requests.map(async ({ kind, channel }) => {
      const copy = await generateCopy({ brief: plan.brief, kind, channel, variant: 0 });
      return newAsset(channel ?? kind, kind, channel, copy);
    }),
  );
  plan.assets.push(newAsset("form", "form", null, { content: defaultForm(), source: "template" }));
  plan.status = "drafting";
  log(plan, user, "Approved plan", `${selected.length} channels, ${dollars(budget)}, about ${registrations} registrations`);
}

export function editAsset(plan, assetId, content, user) {
  const asset = draftableAsset(plan, assetId);
  asset.content = cleanContent(asset, content);
  asset.source = "edited";
  // An approval belongs to the exact text that was approved, so any edit removes it.
  const wasApproved = asset.status === "approved";
  asset.status = "draft";
  asset.approvedBy = null;
  log(plan, user, "Edited asset", nameOf(asset) + (wasApproved ? " (approval removed)" : ""));
}

export async function regenerateAsset(plan, assetId, user) {
  const asset = draftableAsset(plan, assetId);
  asset.variant += 1;
  const copy =
    asset.kind === "form"
      ? { content: defaultForm(), source: "template" }
      : await generateCopy({ brief: plan.brief, kind: asset.kind, channel: asset.channel, variant: asset.variant });
  const wasApproved = asset.status === "approved";
  Object.assign(asset, copy, { status: "draft", approvedBy: null });
  log(plan, user, "Regenerated asset", nameOf(asset) + (wasApproved ? " (approval removed)" : ""));
}

export async function approveAsset(plan, assetId, user) {
  const asset = draftableAsset(plan, assetId);
  if (asset.status === "approved") throw new AppError(409, "This asset is already approved.");
  const issues = checkAsset(asset).map((issue) => issue.message);
  if (!issues.length) issues.push(...(await findPromisesWithAi(asset)));
  if (issues.length) throw new AppError(422, "Fix these before approving.", issues);

  asset.status = "approved";
  asset.approvedBy = user.email;
  log(plan, user, "Approved asset", nameOf(asset));
}

export function launch(plan, confirmed, user, now = new Date()) {
  requireDraftsOpen(plan);
  if (confirmed !== true) throw new AppError(400, "Confirm the launch first.");

  const issues = launchBlockers(plan, now);
  if (issues.length) throw new AppError(422, "Not ready to launch.", issues);

  const action = plan.status === "paused" ? "Relaunched campaigns" : "Launched campaigns";
  plan.status = "launched";
  plan.live = plan.assets.map((asset) => ({
    name: nameOf(asset),
    assetId: asset.id,
    kind: asset.kind,
    reference: `SIM-${asset.id.toUpperCase()}-${plan.id.slice(0, 6).toUpperCase()}`,
    budget: plan.options.find((option) => option.channel === asset.channel)?.budget ?? null,
    launchedAt: now.toISOString(),
  }));
  log(plan, user, action, plan.live.map((item) => item.name).join(", "));
}

// Stops everything so a mistake can be corrected. Launching again needs every asset approved.
export function pause(plan, user) {
  requireStatus(plan, "launched", "Only live campaigns can be paused.");
  plan.status = "paused";
  log(plan, user, "Paused campaigns", plan.live.map((item) => item.name).join(", "));
}

// Approved assets are checked again here, in case the rules changed after the approval.
export function launchBlockers(plan, now = new Date()) {
  const issues = plan.assets
    .filter((asset) => asset.status !== "approved" || checkAsset(asset).length)
    .map((asset) => `${nameOf(asset)} ${asset.status === "approved" ? "no longer passes its checks. Edit it." : "is not approved."}`);
  if (isInPast(plan.brief, now)) issues.push("The event date has passed.");
  return issues;
}

// What the API sends to the browser: the plan plus values worked out from it.
export function present(plan) {
  return {
    ...plan,
    totals: totals(plan.options),
    assets: plan.assets.map((asset) => ({ ...asset, name: nameOf(asset), issues: checkAsset(asset) })),
    launchBlockers: draftsOpen(plan) ? launchBlockers(plan) : [],
  };
}

export function nameOf(asset) {
  if (asset.kind === "ad") return CHANNELS[asset.channel].name;
  return asset.kind === "landing" ? "Landing page" : "Registration form";
}

function newAsset(id, kind, channel, { content, source }) {
  return { id, kind, channel, content, source, variant: 0, status: "draft", approvedBy: null };
}

function requireStatus(plan, status, message) {
  if (plan.status !== status) throw new AppError(409, message);
}

// Assets can change while they are first reviewed, and again while the campaigns are paused.
const draftsOpen = (plan) => plan.status === "drafting" || plan.status === "paused";

function requireDraftsOpen(plan) {
  if (!draftsOpen(plan))
    throw new AppError(409, plan.status === "launched" ? "These campaigns are live. Pause them first." : "Approve the plan first.");
}

function draftableAsset(plan, assetId) {
  requireDraftsOpen(plan);
  const asset = plan.assets.find((item) => item.id === assetId);
  if (!asset) throw new AppError(404, "This plan has no such asset.");
  return asset;
}

// Keeps only the fields this asset is meant to have. Rule problems are allowed here:
// a bad draft can be saved, it just can't be approved.
function cleanContent(asset, content) {
  const result = {};
  for (const key of Object.keys(textFieldsFor(asset))) {
    const text = content?.[key];
    if (typeof text !== "string" || text.length > 5000) throw new AppError(400, `"${key}" must be text under 5,000 characters.`);
    result[key] = text;
  }
  if (asset.kind === "form") result.fields = cleanFormFields(content.fields);
  return result;
}

function cleanFormFields(fields) {
  if (!Array.isArray(fields) || fields.length > 15) throw new AppError(400, "A form can have up to 15 fields.");
  return fields.map((field, index) => {
    if (!FORM_FIELD_TYPES.includes(field?.type) || typeof field.label !== "string" || field.label.length > 300)
      throw new AppError(400, "A form field has an unknown type or a bad label.");
    return { id: `field-${index + 1}`, type: field.type, label: field.label, required: field.required === true };
  });
}

function log(plan, user, action, detail) {
  plan.audit.push({ at: new Date().toISOString(), user: user.email, action, detail });
}
