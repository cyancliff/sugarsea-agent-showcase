import assert from "node:assert/strict";
import test from "node:test";
import { decideReply, type MessageContext } from "../src/qq/reply-gate.js";

const base: MessageContext = {
  text: "synthetic prompt",
  lane: "responsive",
  explicitlyMentionsAgent: true,
  addressedToOther: false,
  recentlyReplied: false,
  highRisk: false,
  enabled: true,
  budgetAvailable: true,
};

test("an explicit responsive message can enter the response path", () => {
  assert.deepEqual(decideReply(base), { allowed: true, reason: "eligible" });
});

test("higher-priority safety gates override a mention or downstream approval", () => {
  assert.equal(decideReply({ ...base, addressedToOther: true }).reason, "addressed_to_other");
  assert.equal(decideReply({ ...base, highRisk: true }).reason, "high_risk");
  assert.equal(decideReply({ ...base, budgetAvailable: false }).reason, "budget_exhausted");
});

test("ambient replies observe a cooldown while explicit mentions remain eligible", () => {
  const ambient = { ...base, lane: "ambient" as const, explicitlyMentionsAgent: false, recentlyReplied: true };
  assert.equal(decideReply(ambient).reason, "cooldown");
  assert.equal(decideReply({ ...ambient, explicitlyMentionsAgent: true }).allowed, true);
});
