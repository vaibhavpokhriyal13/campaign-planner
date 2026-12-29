import { CHANNELS } from "../catalog.js";

const MIN_OPTIONS = 4;

// Suggests 4 to 6 channels for a brief and splits the budget between them.
export function recommend(brief) {
  const ranked = Object.entries(CHANNELS)
    .map(([channel, info]) => ({ channel, info, weight: info.weight * (info.fit[brief.audience] ?? 1) }))
    .sort((a, b) => b.weight - a.weight);

  // A channel whose share is below its minimum is not worth running. Drop the one furthest
  // below, share its money out again, and repeat. Always keep 4.
  let chosen = ranked.filter((item) => item.weight > 0);
  while (chosen.length > MIN_OPTIONS) {
    const coverage = (item) => shareOf(item, chosen, brief.budget) / item.info.minimum; // no minimum gives Infinity
    const worst = chosen.reduce((a, b) => (coverage(b) < coverage(a) ? b : a));
    if (coverage(worst) >= 1) break;
    chosen = chosen.filter((item) => item !== worst);
  }
  const budgets = splitByFit(chosen, brief.budget);

  return chosen.map((item) => ({
    channel: item.channel,
    audience: item.info.targeting(brief),
    reason: item.info.reason,
    budget: budgets.get(item.channel),
    costPerRegistration: item.info.costPerRegistration,
    maxRegistrations: item.info.maxRegistrations,
    selected: true,
  }));
}

// Shares the budget by weight, but gives no channel more than its sign-up limit can use.
// What a full channel can't use is shared between the others.
function splitByFit(chosen, budget) {
  const budgets = new Map();
  let open = chosen;
  let left = budget;
  for (;;) {
    const full = open.filter((item) => shareOf(item, open, left) > mostUseful(item.info));
    if (!full.length) break;
    for (const item of full) {
      budgets.set(item.channel, mostUseful(item.info));
      left -= mostUseful(item.info);
    }
    open = open.filter((item) => !full.includes(item));
  }

  for (const item of open) budgets.set(item.channel, shareOf(item, open, left));
  // Rounding down leaves a few dollars. Give them to the strongest channels with room.
  left -= open.reduce((sum, item) => sum + budgets.get(item.channel), 0);
  for (const item of open) {
    const extra = Math.min(left, mostUseful(item.info) - budgets.get(item.channel));
    budgets.set(item.channel, budgets.get(item.channel) + extra);
    left -= extra;
  }
  return budgets;
}

// The budget at which a channel reaches its sign-up limit. More money buys nothing.
export const mostUseful = ({ costPerRegistration, maxRegistrations }) => Math.ceil(costPerRegistration * maxRegistrations);

function shareOf(item, chosen, budget) {
  const totalWeight = chosen.reduce((sum, other) => sum + other.weight, 0);
  return Math.floor((budget * item.weight) / totalWeight / 10) * 10;
}

// A small audience can't give more sign-ups than its limit, whatever the budget.
export function estimate(option) {
  return Math.min(affordable(option.budget, option.costPerRegistration), option.maxRegistrations);
}

// Computers store $8.33 slightly wrong, so 50 sign-ups can come out as 49.99999. The tiny extra fixes that.
const affordable = (budget, cost) => Math.floor(budget / cost + 1e-9);

// Splits the budget between the selected channels to get the most sign-ups:
// fill the cheapest channel up to its limit, then the next cheapest, until the money runs out.
// Every sign-up counts the same, so buying the cheapest ones first gives the highest total.
export function splitForMostSignUps(options, budget) {
  let left = budget;
  const budgets = new Map();
  for (const option of options.filter((item) => item.selected).sort((a, b) => a.costPerRegistration - b.costPerRegistration)) {
    const signUps = Math.min(affordable(left, option.costPerRegistration), option.maxRegistrations);
    const spend = Math.min(left, Math.ceil(signUps * option.costPerRegistration));
    budgets.set(option.channel, spend);
    left -= spend;
  }
  return options.map((option) => {
    const spend = budgets.get(option.channel) ?? 0;
    return { ...option, budget: spend, selected: spend > 0 };
  });
}

export function totals(options) {
  const selected = options.filter((option) => option.selected);
  return {
    budget: selected.reduce((sum, option) => sum + option.budget, 0),
    registrations: selected.reduce((sum, option) => sum + estimate(option), 0),
  };
}
