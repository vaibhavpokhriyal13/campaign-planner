import { planChangeRoute } from "../../../../../../lib/api.js";
import { editAsset } from "../../../../../../lib/planner.js";

export const PATCH = planChangeRoute(({ plan, body, user, params }) => editAsset(plan, params.assetId, body.content, user));
