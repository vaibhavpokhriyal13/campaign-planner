import { planChangeRoute } from "../../../../../lib/api.js";
import { launch } from "../../../../../lib/planner.js";

export const POST = planChangeRoute(({ plan, body, user }) => launch(plan, body.confirm, user));
