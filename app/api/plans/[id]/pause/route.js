import { planChangeRoute } from "../../../../../lib/api.js";
import { pause } from "../../../../../lib/planner.js";

export const POST = planChangeRoute(({ plan, user }) => pause(plan, user));
