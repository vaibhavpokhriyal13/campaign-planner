import jwt from "jsonwebtoken";
import { AppError } from "./errors.js";

export const COOKIE = "session";
const EIGHT_HOURS = 8 * 60 * 60;

// Fictional demo users. The login page lets a reviewer pick one, with no password.
export const USERS = [
  { email: "maya@connected.example.edu", name: "Maya Torres", role: "marketing" },
  { email: "sam@connected.example.edu", name: "Sam Reed", role: "advisor" },
];

function secret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") throw new Error("Set SESSION_SECRET in production.");
  return "local-development-only";
}

export function sessionCookie(user) {
  const token = jwt.sign({ email: user.email }, secret(), { algorithm: "HS256", expiresIn: EIGHT_HOURS });
  return cookie(token, EIGHT_HOURS);
}

export const clearedCookie = () => cookie("", 0);

function cookie(value, maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

// The token holds only the email. The role comes from our own list, never from the browser.
export function userFromToken(token) {
  try {
    const { email } = jwt.verify(token ?? "", secret(), { algorithms: ["HS256"] });
    return USERS.find((user) => user.email === email) ?? null;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
}

export function userFromRequest(request) {
  const cookies = (request.headers.get("cookie") ?? "").split(/; */);
  const session = cookies.find((item) => item.startsWith(`${COOKIE}=`));
  return userFromToken(session?.slice(COOKIE.length + 1));
}

export function requireMarketing(request) {
  const user = userFromRequest(request);
  if (!user) throw new AppError(401, "Sign in first.");
  if (user.role !== "marketing") throw new AppError(403, "Only Marketing users can use the planner.");
  return user;
}
