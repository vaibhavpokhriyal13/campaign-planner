import { planChangeRoute } from "../../../../../../lib/api.js";
import { updateOption } from "../../../../../../lib/planner.js";

export const PATCH = planChangeRoute(({ plan, body, user, params }) => updateOption(plan, params.channel, body, user));
