import { clearedCookie } from "../../../lib/auth.js";

export function POST() {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": clearedCookie() } });
}
