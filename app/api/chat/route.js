import { loadPlan, marketingRoute, readBody } from "../../../lib/api.js";
import { readMessage } from "../../../lib/chat.js";
import { AppError } from "../../../lib/errors.js";
import { present } from "../../../lib/planner.js";

export const POST = marketingRoute(async ({ request }) => {
  const { message, planId } = await readBody(request);
  if (typeof message !== "string" || !message.trim() || message.length > 500)
    throw new AppError(400, "Write a message of up to 500 characters.");
  const plan = planId ? present(await loadPlan(String(planId))) : null;
  return readMessage(message, plan);
});
