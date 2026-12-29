import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { brief } from "./helpers.js";
import { generateCopy } from "../lib/generators/index.js";

const request = { brief, kind: "ad", channel: "retargeting", variant: 0 };
const geminiAnswer = (content) =>
  Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(content) }] } }] });

afterEach(() => {
  mock.restoreAll();
  delete process.env.GEMINI_API_KEY;
});

test("without a key, templates are used and nothing is sent over the network", async () => {
  const network = mock.method(globalThis, "fetch", async () => assert.fail("no request expected"));
  assert.equal((await generateCopy(request)).source, "template");
  assert.equal(network.mock.callCount(), 0);
});

test("with a key, the LLM answer is used and unknown fields are dropped", async () => {
  process.env.GEMINI_API_KEY = "test";
  mock.method(globalThis, "fetch", async () => geminiAnswer({ headline: "Hello", description: "World", extra: "no" }));
  assert.deepEqual(await generateCopy(request), { source: "llm", content: { headline: "Hello", description: "World" } });
});

test("if the LLM fails or answers badly, templates take over", async () => {
  process.env.GEMINI_API_KEY = "test";
  mock.method(console, "error", () => {});
  for (const answer of [() => new Response("busy", { status: 503 }), () => geminiAnswer({ headline: "Only half" })]) {
    mock.method(globalThis, "fetch", async () => answer());
    assert.equal((await generateCopy(request)).source, "template");
  }
});
