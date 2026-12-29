import { planChangeRoute } from "../../../../../../../lib/api.js";
import { regenerateAsset } from "../../../../../../../lib/planner.js";

export const POST = planChangeRoute(({ plan, user, params }) => regenerateAsset(plan, params.assetId, user));
