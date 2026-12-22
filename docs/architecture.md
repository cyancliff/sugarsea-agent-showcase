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

## Showcase code

`src/` is a small standalone reference slice. It demonstrates selected contracts in executable form. It deliberately omits production adapters, private policy, account wiring, model prompts, and deployment configuration.
