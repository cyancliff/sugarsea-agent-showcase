import assert from "node:assert/strict";
import test from "node:test";
import { runToolLoop, type LoopOptions } from "../src/agent/tool-loop.js";

const defaults: LoopOptions = {
  maxToolRounds: 2,
  timeoutMs: 2000,
  model: async () => ({ call: { name: "lookup", query: "club" } }),
  lookup: async () => "Maple",
};

test("two lookups feed the next turn and only final deltas are published", async () => {
  const result = await runToolLoop({
    ...defaults,
    model: async (history, delta) => {
      if (history.length < 2) {
        delta("unverified draft");
        return { call: { name: "lookup", query: history.length ? "time" : "place" } };
      }
      for (const item of history) delta(item.text);
      return { sources: history.map(item => item.source) };
    },
    lookup: async query => query === "place" ? "Maple" : " at six",
  });
  assert.equal(result.status, "answered");
  assert.equal(result.text, "Maple at six");
  assert.deepEqual(result.evidence.map(item => item.source), ["s1", "s2"]);
});

test("repeated requests stop before the first over-budget lookup", async () => {
  for (const maxToolRounds of [0, 2]) {
    let calls = 0;
    const result = await runToolLoop({
      ...defaults, maxToolRounds, lookup: async () => String(++calls),
    });
    assert.equal(result.status, "budget_exhausted");
    assert.equal(calls, maxToolRounds);
  }
});

test("a fabricated citation suppresses the entire answer", async () => {
  const result = await runToolLoop({
    ...defaults,
    model: async (history, delta) => {
      if (!history.length) return { call: { name: "lookup", query: "club" } };
      delta("unverified");
      return { sources: ["s1", "s2"] };
    },
  });
  assert.deepEqual(result, { status: "invalid_source" });
});

test("a pre-cancelled request never starts the model", async () => {
  let calls = 0;
  const result = await runToolLoop({
    ...defaults, signal: AbortSignal.abort(), model: async () => { calls++; return { sources: [] }; },
  });
  assert.equal(result.status, "cancelled");
  assert.equal(calls, 0);
});

test("caller cancellation during lookup prevents another model turn", async () => {
  const controller = new AbortController();
  let turns = 0;
  const result = await runToolLoop({
    ...defaults, signal: controller.signal,
    model: async () => {
      turns++;
      return { call: { name: "lookup", query: "club" } };
    },
    lookup: async () => { controller.abort(); return "late"; },
  });
  assert.equal(result.status, "cancelled");
  assert.equal(turns, 1);
});

test("a stalled model times out and its late call cannot start a tool", async () => {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  let calls = 0;
  const result = await runToolLoop({
    ...defaults, timeoutMs: 15,
    model: async () => { await pending; return { call: { name: "lookup", query: "club" } }; },
    lookup: async () => { calls++; return "late"; },
  });
  assert.equal(result.status, "deadline");
  release();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 0);
});

test("provider failures are distinct from timeouts", async () => {
  await assert.rejects(runToolLoop({
    ...defaults, lookup: async () => { throw new Error("offline fixture failed"); },
  }), /offline fixture failed/);
});
