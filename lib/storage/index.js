import path from "node:path";
import { createFileStore } from "./file.js";
import { createMongoStore } from "./mongo.js";

// Both stores have the same four functions: list, get, insert, replace.
export function getStore() {
  // Kept on globalThis so hot reloads in development reuse one database connection.
  globalThis.planStore ??= createStore();
  return globalThis.planStore;
}

function createStore() {
  if (process.env.MONGODB_URI) return createMongoStore(process.env.MONGODB_URI);
  // Vercel's disk is wiped between requests, so fail clearly instead of losing plans.
  if (process.env.VERCEL) throw new Error("Set MONGODB_URI: the file store does not work on Vercel.");
  const file = process.env.DATA_FILE || path.join(process.cwd(), "data", "plans.json");
  return createFileStore(file);
}
