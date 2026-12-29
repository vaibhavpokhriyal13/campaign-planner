import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { sessionCookie, USERS } from "../lib/auth.js";

// Tests always use a fresh file store and the offline templates.
process.env.DATA_FILE = path.join(mkdtempSync(path.join(tmpdir(), "planner-")), "plans.json");
delete process.env.MONGODB_URI;
delete process.env.GEMINI_API_KEY;

export const marketing = USERS.find((user) => user.role === "marketing");
export const advisor = USERS.find((user) => user.role === "advisor");

export const brief = {
  eventType: "Webinar",
  program: "Online MBA",
  title: "Online MBA Webinar",
  date: "2099-01-14",
  time: "18:00",
  timezone: "America/New_York",
  audience: "Working professionals",
  goal: 100,
  budget: 4000,
};

// Calls a real route handler, the way Next.js would.
export async function call(handler, { user, params = {}, body, cookie } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (user) headers.cookie = sessionCookie(user).split(";")[0];
  if (cookie) headers.cookie = cookie;
  const request = new Request("http://localhost/api", {
    method: body ? "POST" : "GET",
    headers,
    body: body && JSON.stringify(body),
  });
  const response = await handler(request, { params: Promise.resolve(params) });
  return { status: response.status, data: await response.json() };
}
