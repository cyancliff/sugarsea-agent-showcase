import assert from "node:assert/strict";
import test from "node:test";
import { settleEffect } from "../src/tasks/settlement.js";

test("applied effects settle with their receipt", () => {
  assert.deepEqual(settleEffect({ previous: { state: "pending", attempt: 1 }, result: "applied", receipt: "receipt-synthetic-1", maxAttempts: 3 }), {
    state: "completed", attempt: 1, receipt: "receipt-synthetic-1",
  });
});

test("unknown effects are blocked instead of retried blindly", () => {
  assert.deepEqual(settleEffect({ previous: { state: "pending", attempt: 1 }, result: "unknown", maxAttempts: 3 }), {
    state: "blocked", attempt: 1,
  });
});

test("a confirmed non-delivery can retry within a bounded attempt budget", () => {
  assert.equal(settleEffect({ previous: { state: "pending", attempt: 1 }, result: "not_applied", maxAttempts: 3 }).state, "retryable");
  assert.equal(settleEffect({ previous: { state: "pending", attempt: 3 }, result: "not_applied", maxAttempts: 3 }).state, "blocked");
});
