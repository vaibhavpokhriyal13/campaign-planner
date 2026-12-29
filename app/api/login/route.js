import { readBody, respond } from "../../../lib/api.js";
import { sessionCookie, USERS } from "../../../lib/auth.js";
import { AppError } from "../../../lib/errors.js";

export async function POST(request) {
  let user;
  const response = await respond(async () => {
    const { email } = await readBody(request);
    user = USERS.find((item) => item.email === email);
    if (!user) throw new AppError(401, "Unknown user.");
    return { name: user.name, role: user.role };
  });
  if (user) response.headers.set("Set-Cookie", sessionCookie(user));
  return response;
}
