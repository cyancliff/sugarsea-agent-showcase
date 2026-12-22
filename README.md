# SugarSea Agent Showcase

SugarSea Assistant is a personal, long-running agent project built around an autonomous runtime, scoped long-term memory, and controlled message interaction. This repository is a curated technical showcase. It contains synthetic examples and standalone reference code, while the complete production repository, private persona, live accounts, and operational data remain private.

## What this repository demonstrates

- **Agent loop** — event and heartbeat triggers, bounded admission, idempotent event handling, and explicit outcomes.
- **Memory boundaries** — scope-aware recall, versioned facts, correction, and forgetting.
- **Reply gating** — separating message relevance, permission to respond, and output safety.
- **Task reliability** — durable-intent patterns, receipts, retries, and conservative handling of unknown outcomes.
- **Evaluation** — labeled retrieval metrics, controlled comparisons, pressure scenarios, and explicit limits on conclusions.
- **Validation** — focused contract and integration-style tests using synthetic inputs and controlled dependencies.

## Architecture

```mermaid
flowchart LR
  E[Event or heartbeat] --> A[Admission and scope]
  A --> P[Perception and memory recall]
  P --> D[Decision and reply gate]
  D --> X[Bounded tools or internal action]
  X --> R[Receipt and durable outcome]
  R --> O[Audit and evaluation]
```

The production system is a TypeScript application with an Agent Core, a platform-independent Memory OS, QQ as one interaction surface, and a browser Workbench. The code in `src/` is a small, runnable reference slice. It illustrates selected contracts and is not the full production service.

## Run the reference suite

Requirements: Node.js 22 or newer.

```bash
npm ci
npm test
npm run typecheck
npm run evaluate:retrieval
```

The checks are deterministic and offline. They do not connect to QQ, external model providers, or production data. `evaluate:retrieval` runs the small synthetic benchmark included here. Its results are independent from the private-project experiments summarized in the documentation.

## Evaluation experiments

The evaluation notes summarize separate controlled experiments from the private project. The corpora were synthetic. Their results describe those experiments and do not establish production accuracy or generalization.

See [Testing and evaluation](docs/testing-and-evaluation.md) for the distinction between implementation validation and model/behavior evaluation.

## Privacy and scope

This showcase intentionally excludes private persona material, real conversations, account identifiers, credentials, production configuration, server operation records, and the private repository's Git history. All examples in this repository are synthetic.

## Repository map

```text
src/agent/       Event admission and autonomous tick contracts
src/memory/      Scope-aware reference memory store
src/qq/          Reply eligibility and safety gates
src/tasks/       Idempotent task receipt and settlement example
src/security/    Public URL validation helpers
tests/           Deterministic contract and integration-style tests
docs/            Architecture, evaluation, and privacy notes
```
