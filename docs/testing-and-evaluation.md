# Testing and evaluation

The [public tests](../tests/) check how the reference code behaves. The [experiments](#private-project-experiments) measure how the full project performed on controlled tasks. Each uses its own inputs and scoring rules.

## Public checks

Run `npm ci` once with Node.js 22 or later. Then run `npm run check` for type checking, tests and a synthetic retrieval demo. All three steps run locally.

| Contract | What a failing test would reveal |
| --- | --- |
| [Event handling](../tests/agent.test.ts) | Concurrent duplicates execute twice, or a timed-out tick fails to signal cancellation |
| [Scoped memory](../tests/memory.test.ts) | Another scope reads or forgets a fact, or a correction fails to advance its revision |
| [Reply eligibility](../tests/qq-gate.test.ts) | An explicit mention overrides a higher-priority block, or ambient chat bypasses cooldown |
| [Function calling](../tests/tool-loop.test.ts) | A draft escapes, an extra lookup starts, a late result triggers more work, or a fabricated source ID passes validation |
| [Settlement](../tests/settlement.test.ts) | An ambiguous effect is retried, or a confirmed failure exceeds the retry budget |
| [Retrieval metrics](../tests/evaluation.test.ts) | A known ordering yields the wrong score |

The private service also uses temporary SQLite databases and local model and messaging fixtures to exercise persistence, scope isolation and recovery. Public tests use standalone examples with controlled dependencies.

### Try the retrieval scorer

Run `npm run evaluate:retrieval` to score [six synthetic queries](../tools/evaluate-retrieval.ts). The [lexical ranker](../src/evaluation/retrieval.ts) matches query terms and breaks ties by input order. The report includes Recall@3, nDCG@3, reciprocal rank and evidence completeness. Inspect `speaker-1` to see how another speaker's statement can outrank the target. A null completeness value means the query has no required answer evidence.

## Private project experiments

The following studies used synthetic material. The public demo has a different ranker, corpus and cutoff. Its output cannot reproduce these historical numbers.

### Labeled retrieval

Each of 60 queries had six labeled candidates. The six families covered preferences, temporal updates, speaker attribution, multi-evidence questions, insufficient evidence and entity disambiguation. Each query ran through the Memory Core read path in an isolated SQLite database.

| Measure | Scoring rule | Result |
| --- | --- | --- |
| Macro Recall@5 | For each query, divide the number of relevant items in the top five by all relevant items. Average over all 60 queries. Grades 2 and 3 count as relevant, including context that supports clarification. | **95.8%** |
| Complete evidence at five | Among the 50 answerable queries, count a success only when every required item appears in the top five. | **49/50 (98%)** |
| nDCG@16 | Reward higher grades near the top using exponential gain and logarithmic rank discount. | **0.7374** |
| MRR@16 | Average the reciprocal rank of the first relevant item, with zero for a miss. | **0.7056** |

Macro recall includes the ten insufficient-evidence queries. The completeness score excludes them. A query can also retrieve every required fact while missing useful background. These differences explain why the percentages diverge.

Speaker attribution illustrates the cost of a smaller cutoff. The top three contained all required evidence for 2/10 queries in this family. The top five did so for 9/10. Each query had only six candidates, and one author constructed and labeled both splits. This study measures retrieval on those fixtures. Final answers were scored separately.

### Memory QA

**What changes when the model sees long-term evidence?** The same build answered 24 paired synthetic scenarios across six categories. Each scenario started with an isolated SQLite database. Both arms kept the question, preceding turn, pending decisions and constraints fixed. The control removed recalled long-term memory and assistant observations together.

| Input | Strict passes |
| --- | ---: |
| Without recalled memory and observations | 10/24 |
| With recalled memory and observations | **22/24** |

Fourteen cases required a concrete answer. Ten required the model to acknowledge missing information, request clarification or defer action. Passing required the correct status, all mandatory text fragments and no prohibited fragments. The comparison measures the combined contribution of these two evidence sources within one version. A short structured prompt and a small case set limit how far it generalizes. No messages were sent.

### Reply gating

**When should the agent reply immediately?** A serial replay evaluated 400 human-labeled synthetic group chat scenarios. The judge saw the current message, addressing signals and up to eight recent incoming messages. Scenario labels and annotator explanations were withheld.

The four actions were `respond_now`, `wait`, `silent` and `observe`. For precision and recall, only `respond_now` counted as positive.

| Measure | Denominator | Result |
| --- | --- | ---: |
| Reply precision | All predicted immediate replies | **86.2%** |
| Reply recall | All human-labeled immediate replies | **74.1%** |
| Exact four-action agreement | All scenarios | 311/400 |
| Immediate replies to messages explicitly directed to someone else | Directed-to-other scenarios | 0/65 |

Some labels depended on waiting time or cooldown state unavailable to the judge. The same set informed routing revisions, so this is a development benchmark. It measures the decision to speak, with no live QQ sends or assessment of reply quality. The public [gate](../src/qq/reply-gate.ts) illustrates deterministic checks only.

### Candidate and token-budget pressure

Twelve synthetic topics across six conditions produced 72 isolated SQLite snapshots. Two different limits prevented evidence from reaching the model.

- **Rank cutoff.** With 16 candidates, all 12 targets reached the input. At 17 candidates, six targets ranked 17th and fell outside the top 16.
- **Length budget.** In a separate stress condition, every target ranked fifth. Four long distractors used an estimated 1,592 of 1,600 tokens, leaving room for 0/12 targets.

A length-aware heuristic restored 12/12 targets in the long-distractor condition, while the mean number of included distractors rose from 4.0 to 9.8. The generator controlled candidate lengths and word overlap. This trade-off needs validation on broader data.

### Evidence-aware answer policy

Twelve synthetic topics each had four conditions. With evidence retrieved by Memory Core, a baseline passed 37/48 strict checks. A policy constraining both answer scope and evidence status passed **45/48**. At the topic level the combined policy won four comparisons and tied eight.

The same comparison with hand-constructed ideal evidence was scored separately. The unit of comparison was the topic. Each condition had one output per policy, and exact text checks can reject valid paraphrases. These observations measure answer policy under controlled inputs and do not estimate live accuracy.
