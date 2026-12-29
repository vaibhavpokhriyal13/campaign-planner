import { planChangeRoute } from "../../../../../lib/api.js";
import { splitBudget } from "../../../../../lib/planner.js";

export const POST = planChangeRoute(({ plan, body, user }) => splitBudget(plan, body.strategy, user));
