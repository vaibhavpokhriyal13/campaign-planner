import assert from "node:assert/strict";
import { test } from "node:test";
import { dollars } from "../lib/money.js";

test("cents are shown with two digits, whole dollars with none", () => {
  assert.equal(dollars(8.5), "$8.50");
  assert.equal(dollars(4000), "$4,000");
});
