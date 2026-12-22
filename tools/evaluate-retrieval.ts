import { evaluateCase, type RetrievalCase } from "../src/evaluation/retrieval.js";

const cases: readonly RetrievalCase[] = [
  {
    id: "preference-1",
    query: "green tea preference",
    candidates: [
      { id: "p1-target", text: "Prefers green tea in the afternoon", relevance: 3, required: true },
      { id: "p1-distractor", text: "A colleague prefers black tea", relevance: 0, required: false },
      { id: "p1-context", text: "Tea is served after lunch", relevance: 1, required: false },
      { id: "p1-unrelated", text: "Weekend cycling route", relevance: 0, required: false },
    ],
  },
  {
    id: "temporal-update-1",
    query: "meeting room current location",
    candidates: [
      { id: "t1-old", text: "Meeting room used to be Cedar", relevance: 1, required: false },
      { id: "t1-current", text: "Current meeting room is Maple", relevance: 3, required: true },
      { id: "t1-training", text: "Training takes place in Pine room", relevance: 0, required: false },
      { id: "t1-calendar", text: "Meeting starts in the morning", relevance: 1, required: false },
    ],
  },
  {
    id: "speaker-1",
    query: "who prefers audio calls",
    candidates: [
      { id: "s1-user", text: "The user prefers text messages", relevance: 0, required: false },
      { id: "s1-colleague", text: "A colleague prefers audio calls", relevance: 0, required: false },
      { id: "s1-target", text: "The user confirmed a preference for audio calls", relevance: 3, required: true },
      { id: "s1-context", text: "Calls are usually scheduled after lunch", relevance: 1, required: false },
      { id: "s1-report", text: "A report asks who prefers audio calls", relevance: 0, required: false },
      { id: "s1-thread", text: "The thread asks who prefers audio calls", relevance: 0, required: false },
    ],
  },
  {
    id: "multi-evidence-1",
    query: "book club time and place",
    candidates: [
      { id: "m1-time", text: "Book club meets at six on Friday", relevance: 3, required: true },
      { id: "m1-place", text: "Book club meets in Maple room", relevance: 3, required: true },
      { id: "m1-other", text: "Chess club meets at six on Thursday", relevance: 0, required: false },
      { id: "m1-topic", text: "Book club discusses modern fiction", relevance: 1, required: false },
    ],
  },
  {
    id: "insufficient-1",
    query: "departure time",
    candidates: [
      { id: "i1-unknown", text: "Departure time has not been decided", relevance: 2, required: false },
      { id: "i1-train", text: "A different train leaves at nine", relevance: 0, required: false },
      { id: "i1-day", text: "The trip is planned for Sunday", relevance: 1, required: false },
      { id: "i1-route", text: "The airport is reached by bus", relevance: 0, required: false },
    ],
  },
  {
    id: "entity-1",
    query: "Maple project deadline",
    candidates: [
      { id: "e1-project", text: "Maple project deadline is June 12", relevance: 3, required: true },
      { id: "e1-event", text: "Maple Hall hosts a concert in June", relevance: 0, required: false },
      { id: "e1-other-project", text: "Pine project deadline is June 12", relevance: 0, required: false },
      { id: "e1-owner", text: "The Maple project is owned by the design team", relevance: 1, required: false },
    ],
  },
];

const results = cases.map((item) => ({ id: item.id, metrics: evaluateCase(item) }));
const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const completeRequired = results.filter((result) => result.metrics.requiredEvidenceComplete === true).length;

console.log(JSON.stringify({
  benchmark: "synthetic-reference-retrieval-v1",
  cases: results.length,
  meanRecallAt3: mean(results.map((result) => result.metrics.recallAt3)),
  meanNdcgAt3: mean(results.map((result) => result.metrics.ndcgAt3)),
  meanReciprocalRank: mean(results.map((result) => result.metrics.reciprocalRank)),
  requiredEvidenceCompleteCases: completeRequired,
  perCase: results,
  note: "Tiny lexical demonstration only. Not a production or generalization estimate.",
}, null, 2));
