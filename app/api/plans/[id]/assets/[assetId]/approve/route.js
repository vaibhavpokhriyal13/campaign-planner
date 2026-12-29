import { planChangeRoute } from "../../../../../../../lib/api.js";
import { approveAsset } from "../../../../../../../lib/planner.js";

export const POST = planChangeRoute(({ plan, user, params }) => approveAsset(plan, params.assetId, user));
