# Testing and evaluation

Software validation and behavior evaluation answer different questions and are reported separately.

## Implementation validation

The public reference suite is deterministic and offline. It checks:

- duplicate event IDs share one in-flight operation and one settled result;
- bounded ticks signal cancellation at the deadline;
- memory reads and forgetting remain within a scope;
- corrections advance a fact revision without changing its identity;
- explicit addressing, ambient cooldown, high-risk gates, and budgets produce the expected reply decision;
- applied, confirmed-not-applied, and unknown effects settle differently.

`npm run evaluate:retrieval` runs a separate, small synthetic benchmark through a lexical reference ranker. It exists to make the metric definitions and report shape executable. Its tiny corpus is a teaching fixture, not a recreation of the private Memory Core experiments below.

The private project has broader TypeScript, build, SQLite-backed integration, and end-to-end fixture suites. They use synthetic fixtures and controlled model/transport boundaries in offline runs. A passing offline suite does not establish live QQ behavior, external-provider quality, or long-term production reliability.

## Behavior evaluation experiments

The following results come from separate experiments on synthetic corpora in the private project. They are included as project evidence, not as results produced by the small reference implementation in this repository.

### Labeled retrieval

- 60 synthetic questions and 360 labeled candidates across six retrieval families.
- The actual Memory Core SQLite read path was used with isolated temporary databases.
- Recall@5 was 95.8%, nDCG@16 was 0.7374, and MRR@16 was 0.7056.
- 49 of 50 answerable questions included all required evidence in the Top-5 results.

Interpretation: this measures evidence retrieval on the constructed cases. It does not measure final answer accuracy or natural-user recall. Labels were authored by one person, and the development/holdout cases shared an author and template family.

### Candidate and token-budget pressure

- 12 synthetic topics were evaluated across 72 isolated SQLite snapshots.
- The experiment separated a Top-16 candidate cap from a 1,600-token estimated input budget.
- It showed that a relevant item can be omitted either by rank or by earlier long distractors consuming the budget.
- A length-aware heuristic improved selected controlled conditions, while also exposing a trade-off in how many distractors entered the final context.

Interpretation: this is a pressure and ablation study, not evidence of general retrieval gains. The corpus was small and manually constructed. The heuristic was not a learned semantic ranker.

### Evidence-aware answer policy

- A paired synthetic study compared a baseline policy with a combined scope-and-evidence policy.
- Under Core-retrieved evidence, strict anchor checks passed 45/48 conditions for the combined policy and 37/48 for baseline.
- Oracle evidence was reported separately from Core-retrieved evidence so retrieval and answer-policy effects were not conflated.

Interpretation: 48 conditions came from 12 paired topics, not 48 independent topics. Each cell had one model output, and exact-anchor scoring can miss valid paraphrases. These results motivate further evaluation and do not estimate production accuracy.

## Reporting standard

For each experiment, publish the question, unit of analysis, corpus construction, baseline, metric definition, error analysis, and limitations. Keep retrieval quality, evidence delivery, answer correctness, and real-world outcomes as separate claims.
