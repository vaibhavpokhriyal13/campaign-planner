import { marketingRoute, readBody } from "../../../lib/api.js";
import { createPlan, present } from "../../../lib/planner.js";
import { totals } from "../../../lib/rules/recommend.js";
import { getStore } from "../../../lib/storage/index.js";

export const GET = marketingRoute(async () => {
  const plans = await getStore().list();
  return plans.map(({ id, status, brief, createdAt, options }) => ({ id, status, brief, createdAt, options, totals: totals(options) }));
});

export const POST = marketingRoute(async ({ request, user }) => {
  const plan = createPlan(await readBody(request), user);
  await getStore().insert(plan);
  return present(plan);
});
