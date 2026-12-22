import assert from "node:assert/strict";
import test from "node:test";
import { ScopedMemory } from "../src/memory/scoped-memory.js";

test("recall is confined to the requested scope and forgetting is explicit", () => {
  const memory = new ScopedMemory();
  memory.put({ id: "fact-a", scope: { kind: "user", key: "synthetic-a" }, title: "Tea preference", body: "Prefers green tea" });
  memory.put({ id: "fact-b", scope: { kind: "group", key: "synthetic-room" }, title: "Tea preference", body: "Prefers black tea" });
  assert.deepEqual(memory.search({ kind: "user", key: "synthetic-a" }, "green tea").map((fact) => fact.id), ["fact-a"]);
  assert.deepEqual(memory.search({ kind: "user", key: "synthetic-b" }, "green tea"), []);
  assert.equal(memory.forget("fact-a", { kind: "user", key: "synthetic-b" }), false);
  assert.equal(memory.forget("fact-a", { kind: "user", key: "synthetic-a" }), true);
  assert.deepEqual(memory.search({ kind: "user", key: "synthetic-a" }, "green tea"), []);
});

test("correction increments the revision while preserving identity", () => {
  const memory = new ScopedMemory();
  const scope = { kind: "user" as const, key: "synthetic-a" };
  assert.equal(memory.put({ id: "fact", scope, title: "Meeting room", body: "Room Cedar" }).revision, 1);
  assert.equal(memory.put({ id: "fact", scope, title: "Meeting room", body: "Room Maple" }).revision, 2);
  assert.throws(() => memory.put({ id: "fact", scope: { kind: "user", key: "synthetic-b" }, title: "Meeting room", body: "Room Pine" }), /scope_change/u);
});
