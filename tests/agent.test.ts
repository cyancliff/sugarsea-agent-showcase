import assert from "node:assert/strict";
import test from "node:test";
import { IdempotentEventRunner, runBoundedTick, type AgentEvent } from "../src/agent/event-ledger.js";

const event: AgentEvent = { id: "synthetic-event-1", scope: "demo-user", kind: "message", occurredAt: "2026-01-01T00:00:00Z" };

test("duplicate event IDs share one in-flight execution and one result", async () => {
  const runner = new IdempotentEventRunner();
  let calls = 0;
  let release!: (value: string) => void;
  const handle = async () => {
    calls += 1;
    return new Promise<string>((resolve) => { release = resolve; });
  };
  const first = runner.run(event, handle);
  const second = runner.run(event, handle);
  release("accepted");
  const results = await Promise.all([first, second]);
  assert.equal(calls, 1);
  assert.equal(results[0]?.value, "accepted");
  assert.equal(results[1]?.duplicate, true);
});

test("a tick deadline returns a degraded outcome and aborts work", async () => {
  let aborted = false;
  const outcome = await runBoundedTick({
    deadlineMs: 5,
    work: (signal) => new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => { aborted = true; reject(new Error("aborted")); }, { once: true });
    }),
  });
  assert.deepEqual(outcome, { status: "degraded", reason: "tick_deadline" });
  assert.equal(aborted, true);
});
