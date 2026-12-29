import { requireMarketing } from "./auth.js";
import { AppError } from "./errors.js";
import { present } from "./planner.js";
import { getStore } from "./storage/index.js";

// Runs a route and turns errors into clean JSON answers.
export async function respond(work) {
  try {
    return Response.json(await work());
  } catch (error) {
    if (error instanceof AppError) return Response.json({ error: error.message, issues: error.issues }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
  }
}

export async function readBody(request) {
  try {
    const body = await request.json();
    if (body && typeof body === "object") return body;
  } catch {
    // Falls through to the error below.
  }
  throw new AppError(400, "Send a JSON body.");
}

// Every planner route is built with this, so none can forget the role check.
export function marketingRoute(work) {
  return (request, context) =>
    respond(async () => {
      const user = requireMarketing(request);
      return work({ request, user, params: (await context?.params) ?? {} });
    });
}

// A route that changes one plan: load it, apply `change`, save it.
export function planChangeRoute(change) {
  return marketingRoute(async ({ request, user, params }) => {
    const body = await readBody(request);
    const plan = await loadPlan(params.id);
    // The browser sends the version it is showing. If the plan has moved on, stop:
    // nobody should approve text they have not seen.
    if (body.version !== plan.version) throw conflict();

    await change({ plan, body, user, params });

    const expectedVersion = plan.version;
    plan.version += 1;
    if (!(await getStore().replace(plan, expectedVersion))) throw conflict();
    return present(plan);
  });
}

export async function loadPlan(id) {
  const plan = await getStore().get(id);
  if (!plan) throw new AppError(404, "Plan not found.");
  return plan;
}

const conflict = () => new AppError(409, "This plan changed since you opened it. Reload to see the latest version.");
