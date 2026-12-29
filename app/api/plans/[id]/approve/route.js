import { planChangeRoute } from "../../../../../lib/api.js";
import { approvePlan } from "../../../../../lib/planner.js";

export const POST = planChangeRoute(({ plan, user }) => approvePlan(plan, user));
