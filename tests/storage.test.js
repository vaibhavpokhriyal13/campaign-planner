import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createFileStore } from "../lib/storage/file.js";

test("the file store survives many reads and saves at the same time", async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), "planner-"));
  try {
    const store = createFileStore(path.join(folder, "plans.json"));
    const notes = "x".repeat(200000); // a big file makes a clash between a read and a save likely
    await store.insert({ id: "a", version: 1, createdAt: "2027-01-01", notes });

    let saving = true;
    const reader = async () => {
      while (saving) assert.ok(await store.get("a"));
    };
    const saver = async () => {
      for (let i = 0; i < 60; i++) assert.ok(await store.replace({ id: "a", version: 1, createdAt: "2027-01-01", notes }, 1));
      saving = false;
    };
    await Promise.all([saver(), ...Array.from({ length: 8 }, reader)]);
  } finally {
    await rm(folder, { recursive: true });
  }
});
