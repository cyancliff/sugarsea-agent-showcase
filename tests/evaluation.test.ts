import assert from "node:assert/strict";
import test from "node:test";
import { evaluateCase, rank, type RetrievalCase } from "../src/evaluation/retrieval.js";

const item: RetrievalCase = {
  id: "synthetic-case",
  query: "current meeting room",
  candidates: [
    { id: "old", text: "Former meeting room is Cedar", relevance: 1, required: false },
    { id: "current", text: "Current meeting room is Maple", relevance: 3, required: true },
    { id: "other", text: "Lunch menu is available", relevance: 0, required: false },
  ],
};

test("retrieval evaluator reports ranking and required-evidence metrics", () => {
  assert.equal(rank(item)[0]?.id, "current");
  assert.deepEqual(evaluateCase(item), {
    recallAt3: 1,
    ndcgAt3: 1,
    reciprocalRank: 1,
    requiredEvidenceRecall: 1,
    requiredEvidenceComplete: true,
  });
});
