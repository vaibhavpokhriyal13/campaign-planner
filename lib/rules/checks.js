import { textFieldsFor } from "../catalog.js";

// Honest disclaimers such as "does not guarantee admission" are fine,
// so these exact phrases are removed before looking for promises.
const DISCLAIMERS =
  /\b((does|do|is|are|can|will) ?not|(doesn|don|isn|aren|can|won)'t) (a )?(guarantee(d)?|promise)( of)?( admission| a job| outcomes?| results?)?|\bno guarantees? of( admission| a job| outcomes?| results?)?/gi;

const PROMISES = [
  { pattern: /\bguarant(ee|ees|eed|eeing)\b/i, reason: "uses the word “guarantee”" },
  { pattern: /\b(promis(e|es|ed|ing)|ensur(e|es|ed|ing)) (you )?(an? |your )?(admission|acceptance|place|job|visa|scholarship|degree)\b/i, reason: "promises an outcome" },
  { pattern: /\b(assured|automatic|certain|instant) (admission|acceptance|entry)\b/i, reason: "promises admission" },
  { pattern: /\b(admission|acceptance) (is )?(assured|certain|automatic)\b/i, reason: "promises admission" },
  { pattern: /\b(you will|you'll|you are|you're) (definitely |surely )?(be |get )?(admitted|accepted)\b/i, reason: "promises admission" },
  { pattern: /\b(secure|claim|lock in) your (admission|acceptance)\b/i, reason: "promises admission" },
  { pattern: /\b(you will|you'll) (definitely |surely )?(get|land|find|earn|receive) (a|an|the|your)\b[^.!?]*\b(job|raise|promotion|salary|offer|degree|visa|scholarship)\b/i, reason: "promises an outcome" },
  { pattern: /\b(you will|you'll) (definitely |surely )?(get|be) (hired|promoted)\b/i, reason: "promises an outcome" },
  { pattern: /\b(we will|we'll) (get|find|land) you (a job|hired|promoted|admitted|accepted)\b/i, reason: "promises an outcome" },
  { pattern: /\b(100 ?%|100 percent) (job |career )?(placement|admission|acceptance|success|employment|pass)/i, reason: "promises an outcome" },
  { pattern: /\b(double|triple) your (salary|income|pay)\b/i, reason: "promises an outcome" },
];

export function findPromise(text) {
  const plain = text
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "") // invisible characters could hide a banned word
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .replace(DISCLAIMERS, " ");
  return PROMISES.find(({ pattern }) => pattern.test(plain))?.reason ?? null;
}

// Counts characters the way a person would, so an emoji is one, not two.
export function countCharacters(text) {
  return [...text].length;
}

// Returns a list of problems. An empty list means the asset may be approved.
export function checkAsset(asset) {
  const issues = [];

  for (const [key, field] of Object.entries(textFieldsFor(asset))) {
    const text = (asset.content[key] ?? "").trim();
    const length = countCharacters(text);
    if (!text) issues.push({ field: key, message: `${field.label} is empty.` });
    if (length > field.max)
      issues.push({ field: key, message: `${field.label} is ${length} characters. The limit is ${field.max}.` });
    const promise = findPromise(text);
    if (promise) issues.push({ field: key, message: `${field.label} ${promise}. Remove the promise.` });
  }

  if (asset.kind === "form") issues.push(...checkFormFields(asset.content.fields));
  return issues;
}

function checkFormFields(fields) {
  const issues = [];
  if (!fields.some((field) => field.type === "email"))
    issues.push({ field: "fields", message: "The form has no email field." });
  if (!fields.some((field) => field.type === "email_consent"))
    issues.push({ field: "fields", message: "The form has no email-consent field." });
  for (const field of fields) {
    if (!field.label.trim()) issues.push({ field: "fields", message: "A form field has no label." });
    const promise = findPromise(field.label);
    if (promise) issues.push({ field: "fields", message: `“${field.label}” ${promise}. Remove the promise.` });
  }
  return issues;
}
