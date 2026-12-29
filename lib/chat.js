import { AUDIENCES, CHANNELS, EVENT_TYPES, PROGRAMS } from "./catalog.js";
import { isInPast, isRealDate } from "./dates.js";
import { count, dollars } from "./money.js";
import { nameOf } from "./planner.js";

// Turns a plain sentence into a proposed action. It never changes anything itself:
// the browser shows a confirm button, and that button calls the normal API,
// so chat goes through exactly the same checks as the rest of the app.
export function readMessage(message, plan, now = new Date()) {
  const text = message.toLowerCase();
  if (plan && /\bstatus\b/.test(text)) return reply(describe(plan)); // before "plan ...", because of "plan status"
  if (/^\s*(please )?(plan|create|set up|organi[sz]e)\b/.test(text)) return proposePlan(message, now);
  if (!plan) return reply('Start with something like: "Plan a webinar for the Online MBA on Jan 14 with $4,000".');
  if (/\blaunch\b/.test(text)) return proposeLaunch(plan);
  if (/\bapprove\b/.test(text)) return proposeApproval(text, plan);
  if (/\b(next|left|remaining)\b/.test(text)) return reply(describe(plan));
  return reply('You can say "approve the plan", "approve LinkedIn", "approve next", "status" or "launch".');
}

const reply = (text) => ({ text, action: null });

function proposePlan(message, now) {
  const text = message.toLowerCase();
  const program = PROGRAMS.find((name) => text.includes(name.toLowerCase()));
  const date = findDate(text, now);
  const budget = findBudget(text);

  const missing = [];
  if (!program) missing.push(`a program (${PROGRAMS.join(", ")})`);
  if (!date) missing.push('a date such as "Jan 14"');
  if (!budget) missing.push('a budget such as "$4,000"');
  if (missing.length) return reply(`I still need ${missing.join(", and ")}.`);

  const eventType = EVENT_TYPES.find((name) => text.includes(name.toLowerCase())) ?? "Info session";
  const audience = AUDIENCES.find((name) => text.includes(name.toLowerCase()));
  const goal = toNumber(text.match(/([\d,]+) (registrations|people|students|attendees|sign-?ups)/)?.[1]);
  const brief = {
    eventType,
    program,
    title: `${program} ${eventType}`,
    date,
    time: "18:00",
    timezone: "America/New_York",
    audience: audience ?? (/^(Online|M)/.test(program) ? "Working professionals" : "High school students"),
    goal: goal || 100,
    budget,
  };

  const assumed = ["6 PM ET"];
  if (!audience) assumed.push(`audience: ${brief.audience.toLowerCase()}`);
  if (!goal) assumed.push("goal: 100 registrations");
  return {
    text: `${brief.title} on ${date} with ${dollars(budget)}. I assumed ${assumed.join(", ")}.`,
    action: { type: "create", label: "Create this plan", brief },
  };
}

const toNumber = (written) => Number(written?.replaceAll(",", ""));

const UNITS = { k: 1000, thousand: 1000, m: 1000000, million: 1000000 };

// "$4,000", "$4k", "$1.5 million" or "4,000 dollars"
function findBudget(text) {
  const match = text.match(/\$\s*([\d,]+(?:\.\d+)?)\s*(?:(k|thousand|m|million)\b)?/) ?? text.match(/([\d,]+)()\s*dollars\b/);
  return match && Math.round(toNumber(match[1]) * (UNITS[match[2]] ?? 1));
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = `(${MONTHS.map((name) => `${name}|${name.slice(0, 3)}`).join("|")}|sept)\\.?`;
const DAY = "(\\d{1,2})(?:st|nd|rd|th)?";
const YEAR = "(?:,? (\\d{4}))?";
const MONTH_FIRST = new RegExp(`\\b${MONTH} ${DAY}\\b${YEAR}`); // "Jan 14th, 2027"
const DAY_FIRST = new RegExp(`\\b${DAY} (?:of )?${MONTH}(?![a-z])${YEAR}`); // "14 January 2027"

function findDate(text, now) {
  const written = text.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  if (written) return isRealDate(written) ? written : null;

  let [found, monthName, day, writtenYear] = text.match(MONTH_FIRST) ?? [];
  if (!found) [found, day, monthName, writtenYear] = text.match(DAY_FIRST) ?? [];
  if (!found) return null;
  const month = MONTHS.findIndex((name) => name.startsWith(monthName.slice(0, 3))) + 1;
  const dayAndMonth = `${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
  if (writtenYear) return isRealDate(`${writtenYear}-${dayAndMonth}`) ? `${writtenYear}-${dayAndMonth}` : null;

  // No year given: use the next time this date comes around.
  const year = now.getUTCFullYear();
  const event = { date: `${year}-${dayAndMonth}`, time: "18:00", timezone: "America/New_York" };
  const date = isInPast(event, now) ? `${year + 1}-${dayAndMonth}` : event.date;
  return isRealDate(date) ? date : null;
}

function proposeApproval(text, plan) {
  if (plan.status === "launched") return reply("These campaigns are already live.");
  if (plan.status === "planning")
    return {
      text: `Approve ${plan.options.filter((option) => option.selected).length} channels for ${dollars(plan.totals.budget)}, about ${count(plan.totals.registrations)} registrations?`,
      action: { type: "approvePlan", label: "Approve plan" },
    };

  const waiting = plan.assets.filter((asset) => asset.status !== "approved");
  if (!waiting.length) return reply('Everything is approved. Say "launch" when you are ready.');
  const asset = plan.assets.find((item) => mentions(text, item)) ?? (/\bnext\b/.test(text) ? waiting[0] : null);
  if (!asset) return reply(`Which one? Waiting: ${waiting.map(nameOf).join(", ")}. You can also say "approve next".`);
  if (asset.status === "approved") return reply(`${nameOf(asset)} is already approved.`);
  if (asset.issues.length) return reply(`${nameOf(asset)} can't be approved yet: ${asset.issues.map((issue) => issue.message).join(" ")}`);
  return {
    text: `Approve ${nameOf(asset)}? “${asset.content.headline1 ?? asset.content.headline ?? asset.content.subject ?? asset.content.heading ?? asset.content.post}”`,
    action: { type: "approveAsset", label: `Approve ${nameOf(asset)}`, assetId: asset.id },
  };
}

function mentions(text, asset) {
  if (asset.kind === "landing") return text.includes("landing");
  if (asset.kind === "form") return /\bform\b/.test(text);
  const firstWord = CHANNELS[asset.channel].name.toLowerCase().split(" ")[0];
  return text.includes(firstWord);
}

function proposeLaunch(plan) {
  if (plan.status === "launched") return reply("These campaigns are already live.");
  if (plan.status === "planning") return reply("Approve the plan first.");
  if (plan.launchBlockers.length) return reply(`Not ready yet. ${plan.launchBlockers.join(" ")}`);
  return {
    text: `Launch ${plan.assets.length} assets with a total budget of ${dollars(plan.totals.budget)}?`,
    action: { type: "launch", label: "Launch campaigns" },
  };
}

function describe(plan) {
  if (plan.status === "planning") return `Waiting for plan approval: ${dollars(plan.totals.budget)}, about ${count(plan.totals.registrations)} of ${count(plan.brief.goal)} registrations.`;
  if (plan.status === "launched") return `${plan.live.length} items are live.`;
  return plan.launchBlockers.length ? plan.launchBlockers.join(" ") : 'Everything is approved. Say "launch" when you are ready.';
}
