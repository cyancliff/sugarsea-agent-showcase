# Architecture overview

## Production project shape

The private SugarSea Assistant application is a TypeScript service with four main boundaries:

1. **Agent Core** owns event handling, autonomous decisions, action records, and progress adjudication.
2. **Memory OS** owns scoped episodes, knowledge revisions, recall, usage, and lifecycle operations.
3. **Surfaces** translate platform events into typed inputs and translate approved outcomes into delivery attempts. QQ is one surface.
4. **Workbench** provides operator-facing inspection, controls, and audit views.

The design keeps platform adapters outside the decision and memory domains. A message can enter a response candidate path without guaranteeing a reply. Action execution and accepted progress are separate facts.

## Event and action lifecycle

```mermaid
sequenceDiagram
  participant S as Surface
  participant C as Agent Core
  participant M as Memory OS
  participant L as Durable ledger
  participant D as Delivery adapter
  S->>C: normalized event + scope
  C->>L: deduplicate and append event
  C->>M: bounded context read
  C->>C: decide and validate action
  C->>L: persist action intent
  C->>D: execute through a bounded adapter
  D-->>C: outcome or receipt
  C->>L: settle outcome
```

## Function calling

The [reference loop](../src/agent/tool-loop.ts) accepts a typed model adapter and one read-only function, `lookup`. The [two-lookup test](../tests/tool-loop.test.ts) demonstrates how a single answer can draw from multiple observations.

| Model turn | Model output | What the loop keeps |
| --- | --- | --- |
| 1 | Draft text and a request for the meeting room | The tool result “Maple” under source ID `s1` |
| 2 | Draft text and a request for the meeting time | The tool result “at six” under source ID `s2` |
| 3 | Final text citing `s1` and `s2` | “Maple at six” and the two matching observations |

The loop discards draft chunks whenever a tool is requested. It issues source IDs locally and checks every structured citation against this run's observations before returning the final text. This checks provenance only. Whether the cited material supports the answer needs a separate evaluation.

With a two-round tool budget, the third model turn can answer but cannot start another lookup. All turns share one deadline. Caller cancellation or expiry stops the loop and signals the active adapter. A late response cannot schedule a follow-up call. Adapters must cooperate to stop work already in progress.

## Showcase code

`src/` is a small standalone reference slice. It demonstrates selected contracts in executable form. It deliberately omits production adapters, private policy, account wiring, model prompts, and deployment configuration.
