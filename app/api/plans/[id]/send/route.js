import { planChangeRoute } from "../../../../../lib/api.js";
import { sendToSenior } from "../../../../../lib/planner.js";

export const POST = planChangeRoute(({ plan, user }) => sendToSenior(plan, user));
