export type LabeledCandidate = Readonly<{
  id: string;
  text: string;
  relevance: 0 | 1 | 2 | 3;
  required: boolean;
}>;

export type RetrievalCase = Readonly<{
  id: string;
  query: string;
  candidates: readonly LabeledCandidate[];
}>;

export type CaseMetrics = Readonly<{
  recallAt3: number;
  ndcgAt3: number;
  reciprocalRank: number;
  requiredEvidenceRecall: number | null;
  requiredEvidenceComplete: boolean | null;
}>;

function terms(value: string): ReadonlySet<string> {
  return new Set(value.toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []);
}

function lexicalScore(queryTerms: ReadonlySet<string>, candidate: string): number {
  const candidateTerms = terms(candidate);
  let score = 0;
  for (const term of queryTerms) if (candidateTerms.has(term)) score += 1;
  return score;
}

export function rank(caseInput: RetrievalCase): readonly LabeledCandidate[] {
  const queryTerms = terms(caseInput.query);
  return caseInput.candidates
    .map((candidate, index) => ({ candidate, index, score: lexicalScore(queryTerms, candidate.text) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ candidate }) => candidate);
}

export function evaluateCase(caseInput: RetrievalCase, k = 3): CaseMetrics {
  const ordered = rank(caseInput);
  const relevant = caseInput.candidates.filter((candidate) => candidate.relevance >= 2);
  const top = ordered.slice(0, k);
  const foundRelevant = top.filter((candidate) => candidate.relevance >= 2).length;
  const recallAt3 = relevant.length === 0 ? 1 : foundRelevant / relevant.length;

  const dcg = top.reduce((sum, candidate, index) => sum + (2 ** candidate.relevance - 1) / Math.log2(index + 2), 0);
  const ideal = [...caseInput.candidates]
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, k)
    .reduce((sum, candidate, index) => sum + (2 ** candidate.relevance - 1) / Math.log2(index + 2), 0);

  const firstRelevant = ordered.findIndex((candidate) => candidate.relevance >= 2);
  const required = caseInput.candidates.filter((candidate) => candidate.required);
  const requiredFound = required.filter((candidate) => top.some((item) => item.id === candidate.id)).length;

  return {
    recallAt3,
    ndcgAt3: ideal === 0 ? 1 : dcg / ideal,
    reciprocalRank: firstRelevant < 0 ? 0 : 1 / (firstRelevant + 1),
    requiredEvidenceRecall: required.length === 0 ? null : requiredFound / required.length,
    requiredEvidenceComplete: required.length === 0 ? null : requiredFound === required.length,
  };
}
