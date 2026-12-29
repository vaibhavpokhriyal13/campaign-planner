import { loadPlan, marketingRoute, planChangeRoute } from "../../../../lib/api.js";
import { editBrief, present } from "../../../../lib/planner.js";

export const GET = marketingRoute(async ({ params }) => present(await loadPlan(params.id)));

export const PATCH = planChangeRoute(({ plan, body, user }) => editBrief(plan, body.brief, user));
