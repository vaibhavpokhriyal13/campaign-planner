import { cookies } from "next/headers";
import { COOKIE, userFromToken } from "./auth.js";

// The signed-in user, for server-rendered pages.
export async function pageUser() {
  return userFromToken((await cookies()).get(COOKIE)?.value);
}
