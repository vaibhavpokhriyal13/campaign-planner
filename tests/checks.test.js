import assert from "node:assert/strict";
import { test } from "node:test";
import { AUDIENCES, CHANNELS, EVENT_TYPES, PROGRAMS } from "../lib/catalog.js";
import { defaultForm } from "../lib/generators/index.js";
import { templateGenerator } from "../lib/generators/template.js";
import { checkAsset, findPromise } from "../lib/rules/checks.js";
import { brief } from "./helpers.js";

const googleAd = (changes = {}) => ({
  kind: "ad",
  channel: "google",
  content: {
    headline1: "Online MBA webinar",
    headline2: "Join us Jan 14",
    headline3: "Connected University",
    description1: "Meet faculty and ask your questions.",
    description2: "Free to attend.",
    ...changes,
  },
});

test("a Google headline passes at 30 characters and fails at 31", () => {
  assert.deepEqual(checkAsset(googleAd({ headline1: "a".repeat(30) })), []);
  assert.match(checkAsset(googleAd({ headline1: "a".repeat(31) }))[0].message, /31 characters\. The limit is 30/);
});

test("a Google description passes at 90 characters and fails at 91", () => {
  assert.deepEqual(checkAsset(googleAd({ description1: "a".repeat(90) })), []);
  assert.match(checkAsset(googleAd({ description1: "a".repeat(91) }))[0].message, /The limit is 90/);
});

test("empty copy is blocked", () => {
  assert.match(checkAsset(googleAd({ headline2: "   " }))[0].message, /empty/);
});

test("promises of admission or outcomes are found", () => {
  const promises = [
    "Guaranteed admission for everyone",
    "GUARANTEE your future",
    "You will be accepted",
    "You’ll get a job in six months",
    "100% placement record",
    "Double your salary",
    "Secure your admission today",
    "Guar\u200Banteed admission",
    "This does not guarantee admission, but you will be admitted",
  ];
  for (const text of promises) assert.ok(findPromise(text), `should be blocked: ${text}`);
});

test("honest text and disclaimers are allowed", () => {
  const honest = [
    "Attending does not guarantee admission.",
    "Learn how admission works",
    "Meet our admissions team",
    "You will get answers to your questions",
    "Save your seat",
  ];
  for (const text of honest) assert.equal(findPromise(text), null, `should be allowed: ${text}`);
});

test("a form without an email-consent field is blocked", () => {
  const form = defaultForm();
  assert.deepEqual(checkAsset({ kind: "form", content: form }), []);
  form.fields = form.fields.filter((field) => field.type !== "email_consent");
  assert.match(checkAsset({ kind: "form", content: form })[0].message, /email-consent/);
});

test("every template passes the checks for every program, event and audience", async () => {
  const targets = [...Object.keys(CHANNELS).map((channel) => ({ kind: "ad", channel })), { kind: "landing", channel: null }];
  for (const program of PROGRAMS)
    for (const eventType of EVENT_TYPES)
      for (const audience of AUDIENCES)
        for (const target of targets)
          for (const variant of [0, 1, 2]) {
            const longTitle = "T".repeat(80);
            const request = { ...target, variant, brief: { ...brief, program, eventType, audience, title: longTitle, date: "2099-09-30", time: "18:30" } };
            const content = await templateGenerator.generate(request);
            const label = `${program} / ${eventType} / ${target.channel ?? "landing"} / ${variant}`;
            assert.deepEqual(checkAsset({ ...target, content }), [], label);
          }
});

test("promises can't hide behind invisible characters or softer verbs", () => {
  for (const text of ["guar\u00ADanteed admission", "guar\u2060anteed admission", "We promise you admission", "This ensures acceptance"]) assert.ok(findPromise(text), text);
});

test("honest disclaimers written with n't are fine", () => {
  for (const text of ["Attending doesn’t guarantee admission.", "We can't promise admission.", "We don't guarantee a job."]) assert.equal(findPromise(text), null, text);
});

test("a promise to get someone hired is caught, and a plural disclaimer is fine", () => {
  assert.ok(findPromise("We'll get you hired"));
  assert.ok(findPromise("We will get you a job"));
  assert.equal(findPromise("There are no guarantees of admission."), null);
});
