export type MemoryScope = Readonly<{
  kind: "user" | "group";
  key: string;
}>;

export type MemoryFact = Readonly<{
  id: string;
  scope: MemoryScope;
  title: string;
  body: string;
  revision: number;
  active: boolean;
}>;

function scopeKey(scope: MemoryScope): string {
  return `${scope.kind}:${scope.key}`;
}

/** Reference implementation emphasizing scope checks and explicit revisions. */
export class ScopedMemory {
  private readonly facts = new Map<string, MemoryFact>();

  put(input: Omit<MemoryFact, "revision" | "active">): MemoryFact {
    const prior = this.facts.get(input.id);
    if (prior && scopeKey(prior.scope) !== scopeKey(input.scope)) {
      throw new Error("memory_scope_change_requires_new_identity");
    }
    const fact: MemoryFact = {
      ...input,
      revision: (prior?.revision ?? 0) + 1,
      active: true,
    };
    this.facts.set(input.id, fact);
    return fact;
  }

  search(scope: MemoryScope, query: string): readonly MemoryFact[] {
    const terms = tokenize(query);
    if (terms.size === 0) return [];
    return [...this.facts.values()]
      .filter((fact) => fact.active && scopeKey(fact.scope) === scopeKey(scope))
      .map((fact) => ({ fact, score: overlap(terms, tokenize(`${fact.title} ${fact.body}`)) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.fact.id.localeCompare(b.fact.id))
      .map((item) => item.fact);
  }

  forget(id: string, scope: MemoryScope): boolean {
    const prior = this.facts.get(id);
    if (!prior || scopeKey(prior.scope) !== scopeKey(scope)) return false;
    this.facts.set(id, { ...prior, active: false, revision: prior.revision + 1 });
    return true;
  }
}

function tokenize(text: string): ReadonlySet<string> {
  return new Set(text.toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []);
}

function overlap(query: ReadonlySet<string>, text: ReadonlySet<string>): number {
  let score = 0;
  for (const term of query) if (text.has(term)) score += 1;
  return score;
}
